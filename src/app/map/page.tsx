import {
  CONTINENT_1_LEVELS,
  CONTINENT_2_LEVELS,
  CONTINENT_3_LEVELS,
  CONTINENT_4_LEVELS,
  CONTINENT_5_LEVELS,
  CONTINENT_PREVIEWS,
} from "@/data/levels";
import { WorldMapView } from "@/components/WorldMapView";

export default function MapPage() {
  return (
    <WorldMapView
      levels={CONTINENT_1_LEVELS}
      continent2Levels={CONTINENT_2_LEVELS}
      continent3Levels={CONTINENT_3_LEVELS}
      continent4Levels={CONTINENT_4_LEVELS}
      bossLevels={CONTINENT_5_LEVELS}
      previews={CONTINENT_PREVIEWS}
    />
  );
}
