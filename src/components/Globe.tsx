import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  ArcType, buildModuleUrl, CallbackPositionProperty, CallbackProperty, Cartesian2, Cartesian3,
  ClockRange, Color, ColorMaterialProperty, ConstantPositionProperty, ConstantProperty, CzmlDataSource,
  Ellipsoid, EllipsoidTerrainProvider, Entity, Ion, JulianDate, LagrangePolynomialApproximation, Matrix3,
  OpenStreetMapImageryProvider, Rectangle, ReferenceFrame, SampledPositionProperty, SceneMode, ScreenSpaceEventHandler, ScreenSpaceEventType, TimeInterval,
  TileMapServiceImageryProvider, Transforms, Viewer
} from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";

import { ecefToGeodetic } from "../lib/coordinates";
import { dataUrl } from "../lib/data";
import { findPasses, type OrbitSample, type SatellitePass } from "../lib/passes";
import { satelliteInfo, type SatelliteSnapshot } from "../types/satellite";
import type { ImageryMode, LayerState, OrbitViewMode } from "./LayerControls";
import type { ObserverLocation } from "./ObserverPanel";

export interface GlobeHandle {
  setPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
  goToStart: () => void;
  goToNow: () => void;
  resetCamera: () => void;
  flyToSelected: () => void;
  flyToObserver: (location?: ObserverLocation) => void;
  playOneDay: () => void;
}

interface GlobeProps {
  satelliteIds: string[];
  selectedId: string | null;
  hiddenIds: Set<string>;
  layers: LayerState;
  viewMode: OrbitViewMode;
  sampleIntervalSeconds: number;
  imageryMode: ImageryMode;
  observer: ObserverLocation;
  onReady: () => void;
  onError: (message: string) => void;
  onSelect: (id: string) => void;
  onSnapshot: (snapshot: SatelliteSnapshot | null) => void;
  onTimeChange: (time: Date, playing: boolean, speed: number) => void;
  onPasses: (passes: SatellitePass[]) => void;
  onOrbitSamples: (samples: OrbitSample[]) => void;
  selectedHighlightId: string | null;
  initialSpeed: number;
}

interface SatelliteEntities {
  orbit: Entity[];
  inertialOrbit: Entity[];
  groundTracks: Entity[];
  subpoint?: Entity;
  connector?: Entity;
}

const CAMERA_DESTINATION = Cartesian3.fromDegrees(138, 32, 90_000_000);
const FIXED_VIEW_RECTANGLE = Rectangle.fromDegrees(90, -50, 180, 70);

function showOverview(viewer: Viewer, viewMode: OrbitViewMode, duration: number): void {
  if (viewMode === "fixed") viewer.camera.flyTo({ destination: FIXED_VIEW_RECTANGLE, duration });
  else viewer.camera.flyTo({ destination: CAMERA_DESTINATION, duration });
}

function changeSceneMode(viewer: Viewer, viewMode: OrbitViewMode, duration = 0.8): void {
  if (viewMode === "observer") return;
  viewer.trackedEntity = undefined;
  const targetMode = viewMode === "fixed" ? SceneMode.SCENE2D : SceneMode.SCENE3D;
  if (viewer.scene.mode === targetMode) {
    showOverview(viewer, viewMode, duration);
    return;
  }
  if (duration === 0) {
    if (viewMode === "fixed") viewer.scene.morphTo2D(0);
    else viewer.scene.morphTo3D(0);
    showOverview(viewer, viewMode, 0);
    return;
  }
  const removeListener = viewer.scene.morphComplete.addEventListener(() => {
    removeListener();
    showOverview(viewer, viewMode, 0.5);
  });
  if (viewMode === "fixed") viewer.scene.morphTo2D(duration);
  else viewer.scene.morphTo3D(duration);
}

function entitySatelliteId(entity: Entity, time: JulianDate): string | undefined {
  return entity.properties?.satelliteId?.getValue(time) as string | undefined;
}

function activeEntity(entities: Entity[], time: JulianDate): Entity | undefined {
  return entities.find((entity) => entity.availability?.contains(time) && entity.position?.getValue(time));
}

function satellitePosition(entities: Entity[], time: JulianDate, result?: Cartesian3): Cartesian3 | undefined {
  return activeEntity(entities, time)?.position?.getValue(time, result);
}

function updateVisibility(groups: Map<string, SatelliteEntities>, hiddenIds: Set<string>, layers: LayerState, viewMode: OrbitViewMode, selectedId: string | null): void {
  for (const [id, group] of groups) {
    const visible = !hiddenIds.has(id);
    const selected = id === selectedId;
    for (const entity of group.orbit) {
      if (entity.point) entity.point.show = new ConstantProperty(false);
      if (entity.label) entity.label.show = new ConstantProperty(false);
      if (entity.path) {
        entity.path.show = new ConstantProperty(visible && layers.orbits && viewMode === "fixed");
        entity.path.width = new ConstantProperty(selected ? 3 : 1);
      }
    }
    for (const entity of group.inertialOrbit) {
      if (entity.point) {
        entity.point.show = new ConstantProperty(visible && viewMode === "inertial");
        entity.point.pixelSize = new ConstantProperty(selected ? 11 : 5);
      }
      if (entity.label) {
        entity.label.show = new ConstantProperty(visible && viewMode === "inertial");
        entity.label.scale = new ConstantProperty(selected ? 1.15 : 0.72);
      }
      if (entity.path) {
        entity.path.show = new ConstantProperty(visible && layers.orbits && viewMode === "inertial");
        entity.path.width = new ConstantProperty(selected ? 3 : 1);
      }
    }
    const showMapLayers = viewMode !== "observer";
    for (const entity of group.groundTracks) {
      entity.show = visible && layers.groundTracks && showMapLayers;
      if (entity.polyline) entity.polyline.width = new ConstantProperty(selected ? 3 : 1);
    }
    if (group.subpoint) {
      group.subpoint.show = visible && layers.subpoints && showMapLayers;
      if (group.subpoint.point) group.subpoint.point.pixelSize = new ConstantProperty(selected ? 11 : 6);
      if (group.subpoint.label) group.subpoint.label.scale = new ConstantProperty(selected ? 1.15 : 0.72);
    }
    if (group.connector) {
      group.connector.show = visible && layers.connectors && showMapLayers;
      if (group.connector.polyline) group.connector.polyline.width = new ConstantProperty(selected ? 2 : 0.7);
    }
  }
}

function buildInertialPosition(entity: Entity, sampleIntervalSeconds: number): SampledPositionProperty | undefined {
  const start = entity.availability?.start;
  const stop = entity.availability?.stop;
  if (!start || !stop || !entity.position) return undefined;

  const property = new SampledPositionProperty(ReferenceFrame.INERTIAL);
  const times: JulianDate[] = [];
  const positions: Cartesian3[] = [];
  let time = JulianDate.clone(start);

  while (JulianDate.lessThan(time, stop)) {
    const fixed = entity.position.getValue(time);
    const matrix = Transforms.computeFixedToIcrfMatrix(time, new Matrix3());
    if (fixed && matrix) {
      times.push(JulianDate.clone(time));
      positions.push(Matrix3.multiplyByVector(matrix, fixed, new Cartesian3()));
    }
    time = JulianDate.addSeconds(time, sampleIntervalSeconds, new JulianDate());
  }

  const finalFixed = entity.position.getValue(stop);
  const finalMatrix = Transforms.computeFixedToIcrfMatrix(stop, new Matrix3());
  if (finalFixed && finalMatrix) {
    times.push(JulianDate.clone(stop));
    positions.push(Matrix3.multiplyByVector(finalMatrix, finalFixed, new Cartesian3()));
  }
  if (times.length < 2) return undefined;

  property.addSamples(times, positions);
  property.setInterpolationOptions({
    interpolationAlgorithm: LagrangePolynomialApproximation,
    interpolationDegree: Math.min(5, times.length - 1)
  });
  return property;
}

export const Globe = forwardRef<GlobeHandle, GlobeProps>(function Globe(props, ref) {
  const { satelliteIds, selectedId, hiddenIds, layers, viewMode, sampleIntervalSeconds, imageryMode, observer, selectedHighlightId } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const entitiesRef = useRef(new Map<string, SatelliteEntities>());
  const selectedRef = useRef(selectedId);
  const viewModeRef = useRef(viewMode);
  const callbacksRef = useRef(props);
  const oneDayStopRef = useRef<JulianDate | null>(null);
  const [entitiesVersion, setEntitiesVersion] = useState(0);
  selectedRef.current = selectedId;
  viewModeRef.current = viewMode;
  callbacksRef.current = props;

  useImperativeHandle(ref, () => ({
    setPlaying(playing) { if (viewerRef.current) { oneDayStopRef.current = null; viewerRef.current.clock.shouldAnimate = playing; } },
    setSpeed(speed) { if (viewerRef.current) viewerRef.current.clock.multiplier = speed; },
    goToStart() {
      const viewer = viewerRef.current;
      if (viewer) { oneDayStopRef.current = null; viewer.clock.currentTime = JulianDate.clone(viewer.clock.startTime); viewer.clock.shouldAnimate = false; }
    },
    goToNow() {
      const viewer = viewerRef.current;
      if (viewer) { oneDayStopRef.current = null; viewer.clock.currentTime = JulianDate.fromDate(new Date()); viewer.clock.shouldAnimate = false; }
    },
    resetCamera() {
      const viewer = viewerRef.current;
      if (!viewer) return;
      viewer.trackedEntity = undefined;
      showOverview(viewer, viewModeRef.current, 1);
    },
    flyToSelected() {
      const viewer = viewerRef.current;
      const id = selectedRef.current;
      if (!viewer || !id) return;
      const group = entitiesRef.current.get(id);
      const entity = viewModeRef.current === "fixed"
        ? group?.subpoint
        : activeEntity(group?.inertialOrbit ?? [], viewer.clock.currentTime);
      if (entity) viewer.trackedEntity = entity;
    },
    flyToObserver(location) {
      const viewer = viewerRef.current;
      if (!viewer) return;
      viewer.trackedEntity = undefined;
      const { latitudeDeg, longitudeDeg } = location ?? callbacksRef.current.observer;
      if (viewModeRef.current === "fixed") {
        viewer.camera.flyTo({ destination: Rectangle.fromDegrees(longitudeDeg - 0.08, latitudeDeg - 0.05, longitudeDeg + 0.08, latitudeDeg + 0.05), duration: 1 });
      } else {
        viewer.camera.flyTo({ destination: Cartesian3.fromDegrees(longitudeDeg, latitudeDeg, 150_000), duration: 1 });
      }
    },
    playOneDay() {
      const viewer = viewerRef.current;
      if (!viewer) return;
      viewer.clock.currentTime = JulianDate.clone(viewer.clock.startTime);
      viewer.clock.multiplier = 3600;
      viewer.clock.shouldAnimate = true;
      const requestedStop = JulianDate.addSeconds(viewer.clock.startTime, 86_164.0905, new JulianDate());
      oneDayStopRef.current = JulianDate.lessThan(requestedStop, viewer.clock.stopTime)
        ? requestedStop
        : JulianDate.clone(viewer.clock.stopTime);
    }
  }), []);

  useEffect(() => {
    if (!containerRef.current) return;
    Ion.defaultAccessToken = "";
    const viewer = new Viewer(containerRef.current, {
      animation: false, baseLayer: false, baseLayerPicker: false, fullscreenButton: false,
      geocoder: false, homeButton: false, infoBox: false, navigationHelpButton: false,
      sceneModePicker: false, selectionIndicator: true, shouldAnimate: true,
      terrainProvider: new EllipsoidTerrainProvider(), timeline: true
    });
    viewerRef.current = viewer;
    viewer.scene.globe.baseColor = new Color(0.02, 0.06, 0.11, 1);
    viewer.scene.backgroundColor = new Color(0.01, 0.025, 0.06, 1);
    viewer.camera.setView({ destination: CAMERA_DESTINATION });
    changeSceneMode(viewer, callbacksRef.current.viewMode, 0);

    let cancelled = false;
    let clickHandler: ScreenSpaceEventHandler | undefined;
    let lastUpdate = 0;
    void (async () => {
      try {
        const imagery = callbacksRef.current.imageryMode === "detailed"
          ? new OpenStreetMapImageryProvider({
            url: "https://tile.openstreetmap.org/",
            credit: "© OpenStreetMap contributors"
          })
          : await TileMapServiceImageryProvider.fromUrl(buildModuleUrl("Assets/Textures/NaturalEarthII"));
        if (cancelled) return;
        viewer.imageryLayers.addImageryProvider(imagery);
        const source = await CzmlDataSource.load(dataUrl("qzss.czml"));
        if (cancelled) return;
        await viewer.dataSources.add(source);
        if (source.clock) {
          viewer.clock.startTime = JulianDate.clone(source.clock.startTime);
          viewer.clock.stopTime = JulianDate.clone(source.clock.stopTime);
          viewer.clock.currentTime = JulianDate.clone(source.clock.currentTime);
          viewer.clock.multiplier = callbacksRef.current.initialSpeed;
          viewer.clock.clockRange = ClockRange.CLAMPED;
          viewer.timeline.zoomTo(source.clock.startTime, source.clock.stopTime);
        }

        await Transforms.preloadIcrfFixed(new TimeInterval({
          start: viewer.clock.startTime,
          stop: viewer.clock.stopTime
        }));
        if (cancelled) return;

        const groups = new Map<string, SatelliteEntities>();
        for (const id of satelliteIds) groups.set(id, { orbit: [], inertialOrbit: [], groundTracks: [] });
        for (const entity of source.entities.values) {
          const id = entitySatelliteId(entity, viewer.clock.currentTime) ?? entitySatelliteId(entity, viewer.clock.startTime);
          if (id && groups.has(id)) groups.get(id)!.orbit.push(entity);
        }

        for (const [id, group] of groups) {
          const color = group.orbit[0]?.point?.color?.getValue(viewer.clock.startTime) ?? Color.CYAN;
          for (const [index, orbit] of group.orbit.entries()) {
            const start = orbit.availability?.start;
            const stop = orbit.availability?.stop;
            if (!start || !stop || !orbit.position) continue;
            const projected: Cartesian3[] = [];
            let time = JulianDate.clone(start);
            while (JulianDate.lessThanOrEquals(time, stop)) {
              const position = orbit.position.getValue(time);
              const surface = position && Ellipsoid.WGS84.scaleToGeodeticSurface(position);
              if (surface) projected.push(Cartesian3.clone(surface));
              time = JulianDate.addSeconds(time, sampleIntervalSeconds, new JulianDate());
            }
            if (projected.length > 1) {
              group.groundTracks.push(viewer.entities.add({
                id: `ground-${id}-${index}`, properties: { satelliteId: id }, show: false,
                polyline: {
                  positions: projected, width: 1.5, clampToGround: true, arcType: ArcType.GEODESIC,
                  material: new ColorMaterialProperty(color.withAlpha(0.65))
                }
              }));
            }

            const inertialPosition = buildInertialPosition(orbit, sampleIntervalSeconds);
            if (inertialPosition) {
              group.inertialOrbit.push(viewer.entities.add({
                id: `inertial-${id}-${index}`,
                availability: orbit.availability,
                properties: {
                  satelliteId: id,
                  predicted: orbit.properties?.predicted?.getValue(viewer.clock.startTime) ?? false
                },
                position: inertialPosition,
                point: orbit.point?.clone(),
                label: orbit.label?.clone(),
                path: orbit.path?.clone()
              }));
            }
          }
          group.subpoint = viewer.entities.add({
            id: `subpoint-${id}`, properties: { satelliteId: id }, show: false,
            position: new CallbackPositionProperty((time, result) => {
              if (!time) return undefined;
              const position = satellitePosition(group.orbit, time);
              const surface = position && Ellipsoid.WGS84.scaleToGeodeticSurface(position);
              return surface ? Cartesian3.clone(surface, result) : undefined;
            }, false, ReferenceFrame.FIXED),
            point: { pixelSize: 8, color, outlineColor: Color.WHITE, outlineWidth: 1 },
            label: { text: id, fillColor: color, pixelOffset: new Cartesian2(10, -12) }
          });
          group.connector = viewer.entities.add({
            id: `connector-${id}`, properties: { satelliteId: id }, show: false,
            polyline: {
              positions: new CallbackProperty((time) => {
                if (!time) return [];
                const position = satellitePosition(group.orbit, time);
                const surface = position && Ellipsoid.WGS84.scaleToGeodeticSurface(position);
                return position && surface ? [position, surface] : [];
              }, false),
              width: 1, material: new ColorMaterialProperty(color.withAlpha(0.38))
            }
          });
        }
        entitiesRef.current = groups;
        viewer.entities.add({
          id: "observer-location",
          position: Cartesian3.fromDegrees(callbacksRef.current.observer.longitudeDeg, callbacksRef.current.observer.latitudeDeg),
          point: { pixelSize: 11, color: Color.WHITE, outlineColor: Color.fromCssColorString("#0b88b5"), outlineWidth: 3 },
          label: { text: "観測地点", fillColor: Color.WHITE, pixelOffset: new Cartesian2(12, -14) }
        });
        setEntitiesVersion((value) => value + 1);
        updateVisibility(groups, callbacksRef.current.hiddenIds, callbacksRef.current.layers, callbacksRef.current.viewMode, callbacksRef.current.selectedHighlightId);

        clickHandler = new ScreenSpaceEventHandler(viewer.scene.canvas);
        clickHandler.setInputAction((movement: { position: Cartesian2 }) => {
          const picked = viewer.scene.pick(movement.position) as { id?: Entity } | undefined;
          const id = picked?.id && entitySatelliteId(picked.id, viewer.clock.currentTime);
          if (id) callbacksRef.current.onSelect(id);
        }, ScreenSpaceEventType.LEFT_CLICK);

        viewer.clock.onTick.addEventListener((clock) => {
          if (oneDayStopRef.current && JulianDate.greaterThanOrEquals(clock.currentTime, oneDayStopRef.current)) {
            clock.currentTime = JulianDate.clone(oneDayStopRef.current);
            clock.shouldAnimate = false;
            oneDayStopRef.current = null;
          }
          const now = performance.now();
          if (now - lastUpdate < 200) return;
          lastUpdate = now;
          const date = JulianDate.toDate(clock.currentTime);
          callbacksRef.current.onTimeChange(date, clock.shouldAnimate, clock.multiplier);
          const id = selectedRef.current;
          if (!id) { callbacksRef.current.onSnapshot(null); return; }
          const entity = activeEntity(groups.get(id)?.orbit ?? [], clock.currentTime);
          const position = entity?.position?.getValue(clock.currentTime);
          if (!position) { callbacksRef.current.onSnapshot(null); return; }
          callbacksRef.current.onSnapshot({
            ...satelliteInfo(id), ...ecefToGeodetic({ xM: position.x, yM: position.y, zM: position.z }),
            time: date, xM: position.x, yM: position.y, zM: position.z,
            predicted: Boolean(entity?.properties?.predicted?.getValue(clock.currentTime))
          });
        });
        showOverview(viewer, callbacksRef.current.viewMode, 0);
        if (!cancelled) callbacksRef.current.onReady();
      } catch (error) {
        if (!cancelled) callbacksRef.current.onError(error instanceof Error ? error.message : "CZMLの読み込みに失敗しました");
      }
    })();

    return () => {
      cancelled = true;
      clickHandler?.destroy();
      viewerRef.current = null;
      entitiesRef.current.clear();
      if (!viewer.isDestroyed()) viewer.destroy();
    };
  }, [sampleIntervalSeconds, satelliteIds]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || entitiesVersion === 0) return;
    let cancelled = false;
    void (async () => {
      const provider = imageryMode === "detailed"
        ? new OpenStreetMapImageryProvider({ url: "https://tile.openstreetmap.org/", credit: "© OpenStreetMap contributors" })
        : await TileMapServiceImageryProvider.fromUrl(buildModuleUrl("Assets/Textures/NaturalEarthII"));
      if (cancelled || viewer.isDestroyed()) return;
      viewer.imageryLayers.removeAll();
      viewer.imageryLayers.addImageryProvider(provider);
    })();
    return () => { cancelled = true; };
  }, [imageryMode, entitiesVersion]);

  useEffect(() => {
    const marker = viewerRef.current?.entities.getById("observer-location");
    if (marker) marker.position = new ConstantPositionProperty(Cartesian3.fromDegrees(observer.longitudeDeg, observer.latitudeDeg));
  }, [observer, entitiesVersion]);

  useEffect(() => {
    const viewer = viewerRef.current;
    const group = selectedId ? entitiesRef.current.get(selectedId) : undefined;
    if (!viewer || !group || entitiesVersion === 0) {
      props.onPasses([]);
      props.onOrbitSamples([]);
      return;
    }
    const samples: OrbitSample[] = [];
    const stepSeconds = Math.min(120, Math.max(30, sampleIntervalSeconds / 4));
    let time = JulianDate.clone(viewer.clock.startTime);
    while (JulianDate.lessThanOrEquals(time, viewer.clock.stopTime)) {
      const position = satellitePosition(group.orbit, time);
      if (position) samples.push({ time: JulianDate.toDate(time), xM: position.x, yM: position.y, zM: position.z });
      time = JulianDate.addSeconds(time, stepSeconds, new JulianDate());
    }
    const upcoming = findPasses(samples, observer.latitudeDeg, observer.longitudeDeg)
      .filter((pass) => pass.end >= JulianDate.toDate(viewer.clock.currentTime));
    props.onPasses(upcoming);
    props.onOrbitSamples(samples);
  }, [selectedId, observer, sampleIntervalSeconds, entitiesVersion, props.onPasses, props.onOrbitSamples]);

  useEffect(() => {
    updateVisibility(entitiesRef.current, hiddenIds, layers, viewMode, selectedHighlightId);
  }, [hiddenIds, layers, viewMode, selectedHighlightId]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (viewer) changeSceneMode(viewer, viewMode);
  }, [viewMode]);

  return <div ref={containerRef} className="globe" aria-label="QZSS軌道表示" />;
});

