import { useEffect, useRef } from "react";
import {
  buildModuleUrl,
  Cartesian3,
  ClockRange,
  Color,
  CzmlDataSource,
  EllipsoidTerrainProvider,
  Ion,
  JulianDate,
  TileMapServiceImageryProvider,
  Viewer
} from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";

import { dataUrl } from "../lib/data";

interface GlobeProps {
  onReady: () => void;
  onError: (message: string) => void;
}

export function Globe({ onReady, onError }: GlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    Ion.defaultAccessToken = "";
    const viewer = new Viewer(containerRef.current, {
      animation: true,
      baseLayer: false,
      baseLayerPicker: false,
      fullscreenButton: false,
      geocoder: false,
      homeButton: false,
      infoBox: false,
      navigationHelpButton: false,
      sceneModePicker: false,
      selectionIndicator: true,
      shouldAnimate: true,
      terrainProvider: new EllipsoidTerrainProvider(),
      timeline: true
    });
    viewer.scene.globe.baseColor = new Color(0.02, 0.06, 0.11, 1);
    viewer.scene.backgroundColor = new Color(0.01, 0.025, 0.06, 1);
    viewer.camera.setView({ destination: Cartesian3.fromDegrees(138, 32, 65_000_000) });

    let cancelled = false;
    void (async () => {
      try {
        const imagery = await TileMapServiceImageryProvider.fromUrl(
          buildModuleUrl("Assets/Textures/NaturalEarthII")
        );
        if (cancelled) return;
        viewer.imageryLayers.addImageryProvider(imagery);

        const source = await CzmlDataSource.load(dataUrl("qzss.czml"));
        if (cancelled) return;
        await viewer.dataSources.add(source);
        if (source.clock) {
          viewer.clock.startTime = JulianDate.clone(source.clock.startTime);
          viewer.clock.stopTime = JulianDate.clone(source.clock.stopTime);
          viewer.clock.currentTime = JulianDate.clone(source.clock.currentTime);
          viewer.clock.multiplier = source.clock.multiplier;
          viewer.clock.clockRange = ClockRange.CLAMPED;
          viewer.timeline.zoomTo(source.clock.startTime, source.clock.stopTime);
        }
        viewer.camera.setView({ destination: Cartesian3.fromDegrees(138, 32, 90_000_000) });
        if (!cancelled) onReady();
      } catch (error) {
        if (!cancelled) {
          onError(error instanceof Error ? error.message : "CZMLの読み込みに失敗しました");
        }
      }
    })();

    return () => {
      cancelled = true;
      if (!viewer.isDestroyed()) viewer.destroy();
    };
  }, [onError, onReady]);

  return <div ref={containerRef} className="globe" aria-label="QZSS 3D地球表示" />;
}

