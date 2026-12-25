import {
  ALL_LEVELS,
  CONTINENT_1_LEVELS,
  CONTINENT_2_LEVELS,
  CONTINENT_3_LEVELS,
  CONTINENT_4_LEVELS,
  CONTINENT_5_LEVELS,
} from "@/data/levels";
import { ProfileView } from "@/components/ProfileView";

export default function ProfilePage() {
  return (
    <ProfileView
      continent1Levels={CONTINENT_1_LEVELS}
      continent2Levels={CONTINENT_2_LEVELS}
      continent3Levels={CONTINENT_3_LEVELS}
      continent4Levels={CONTINENT_4_LEVELS}
      bossLevels={CONTINENT_5_LEVELS}
      allLevels={ALL_LEVELS}
    />
  );
}
