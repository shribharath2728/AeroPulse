/**
 * Shared EPA AQI scale definitions, timestamp formatters, and profile guidance helpers.
 */

export const EPA_SCALE = [
  { key: 'good', label: '0–50 Good', color: '#10B981' },
  { key: 'moderate', label: '51–100 Moderate', color: '#F59E0B' },
  { key: 'unhealthy_sensitive', label: '101–150 Sensitive', color: '#F97316' },
  { key: 'unhealthy', label: '151–200 Unhealthy', color: '#EF4444' },
  { key: 'severe', label: '201–300 Severe', color: '#BE123C' },
  { key: 'hazardous', label: '301+ Hazardous', color: '#7C3AED' },
];

/**
 * Formats an ISO timestamp into a human-readable relative "Updated X mins ago" string.
 * @param {string | undefined} isoStr - ISO 8601 timestamp string.
 * @returns {string}
 */
export function formatUpdatedAgo(isoStr) {
  if (!isoStr) return 'Updated just now';
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(isoStr).getTime()) / 60000));
  if (diffMin === 0) return 'Updated just now';
  if (diffMin === 1) return 'Updated 1 min ago';
  return `Updated ${diffMin} mins ago`;
}

/**
 * Builds a concise, personalized takeaway string based on user profile and current AQI.
 * @param {{ household?: string, homeSetup?: string, commute?: string[] } | undefined} profile
 * @param {number} aqi
 * @returns {string}
 */
export function getProfileTakeaway(profile, aqi) {
  if (!profile?.household || !profile?.homeSetup || !(profile?.commute || []).length) {
    return 'Select your Household, Home Setup, and Travel Mode above to get guidance tailored to your family.';
  }
  const commute = profile.commute[0];
  const household = profile.household;
  const homeSetup = profile.homeSetup;

  const maskNote =
    aqi > 150 && commute === 'two_wheeler_walk'
      ? 'Wear a snug N95 mask outdoors and check Clean Air Route.'
      : aqi > 100 && commute === 'car'
      ? 'Use car Cabin Recirculation to block roadside dust.'
      : commute === 'work_from_home'
      ? 'Staying indoors cuts commute exposure; air out during the Lowest-AQI Window.'
      : 'Plan outdoor errands during the Lowest-AQI Window below.';

  const homeNote =
    homeSetup === 'drafty_older_home'
      ? 'Seal window gaps with damp cloths.'
      : homeSetup === 'apartment_ac_hepa'
      ? 'Keep your HEPA purifier running.'
      : 'Wet-mop floors instead of dry sweeping.';

  const groupLabel =
    household === 'asthma_sensitive'
      ? 'Asthma-Sensitive'
      : household === 'kids_elderly'
      ? 'Elderly & Children'
      : 'General Adult';

  return `${groupLabel}: ${maskNote} ${homeNote}`;
}
