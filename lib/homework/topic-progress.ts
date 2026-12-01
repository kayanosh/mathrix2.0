import { ks2SkillKey } from "@/lib/ks2";

/**
 * Has a pupil earned a star on this topic?
 *
 * The mastery quiz saves its star under "Topic — the skill it was on", so a
 * topic counts once any of its skills has one. `masteredKeys` are the skill
 * keys the pupil has a star for.
 */
export function topicMastered(topicName: string, masteredKeys: string[]): boolean {
  const prefix = ks2SkillKey(topicName, "");
  return masteredKeys.some((key) => key.startsWith(prefix) && key.length > prefix.length);
}
