/**
 * BMS Profile Domain API Barrel
 */
export * from "./profileApi";
export * from "./workExperienceApi";
export * from "./measurementsApi";
export * from "./skillsApi";
export * from "./profileAccessApi";
export * from "./ratesApi";

import profileApi from "./profileApi";
import workExperienceApi from "./workExperienceApi";
import measurementsApi from "./measurementsApi";
import profileSkillsApi from "./skillsApi";
import profileAccessApi from "./profileAccessApi";
import ratesApi from "./ratesApi";

export {
  profileApi,
  workExperienceApi,
  measurementsApi,
  profileSkillsApi,
  profileAccessApi,
  ratesApi,
};

export default profileApi;
