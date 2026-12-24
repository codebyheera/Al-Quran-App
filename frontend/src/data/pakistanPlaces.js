/**
 * pakistanPlaces.js: towns the search on /prayer-times knows, besides the
 * cities with their own page (prayerCities.js).
 *
 * Locations from GeoNames (geonames.org, CC BY 4.0), each checked against a
 * second estimate because GeoNames has several towns twice or misplaced.
 * [name, latitude, longitude, other spellings people type]
 */

import { CITIES } from './prayerCities.js';

const TOWNS = {
  'Punjab': [
    ['Ahmadpur East', 29.1427, 71.2577],
    ['Alipur', 29.3824, 70.9111],
    ['Arifwala', 30.2906, 73.0657],
    ['Attock', 33.7667, 72.3598, 'campbellpur'],
    ['Bahawalnagar', 29.9983, 73.2527],
    ['Bahawalpur', 29.3978, 71.6752],
    ['Bhakkar', 31.6269, 71.0647],
    ['Bhalwal', 32.2658, 72.8981],
    ['Bhera', 32.4821, 72.9086],
    ['Burewala', 30.1667, 72.65],
    ['Chakwal', 32.9329, 72.8539],
    ['Chichawatni', 30.5301, 72.6916],
    ['Chiniot', 31.7209, 72.9784],
    ['Chishtian', 29.7971, 72.8577],
    ['Chunian', 30.9662, 73.9791],
    ['Daska', 32.3242, 74.3504],
    ['Dera Ghazi Khan', 30.0459, 70.6403, 'dg khan'],
    ['Dina', 33.0316, 73.6038],
    ['Dipalpur', 30.6698, 73.6531, 'depalpur'],
    ['Farooqabad', 31.75, 73.8, 'faruqabad'],
    ['Fateh Jang', 33.5649, 72.6428],
    ['Fort Abbas', 29.1934, 72.8552],
    ['Gojra', 31.1493, 72.6832],
    ['Gujar Khan', 33.2541, 73.3043],
    ['Gujrat', 32.5742, 74.0754],
    ['Hafizabad', 32.071, 73.688],
    ['Harunabad', 29.6121, 73.138, 'haroonabad'],
    ['Hasan Abdal', 33.8218, 72.6892],
    ['Hasilpur', 29.6922, 72.5457],
    ['Haveli Lakha', 30.451, 73.6937],
    ['Hazro', 33.9099, 72.4918],
    ['Jahanian', 30.0393, 71.8167],
    ['Jalalpur Jattan', 32.6412, 74.2056],
    ['Jalalpur Pirwala', 29.5051, 71.222],
    ['Jampur', 29.6424, 70.5952],
    ['Jand', 33.433, 72.0188],
    ['Jaranwala', 31.3332, 73.4187],
    ['Jauharabad', 32.2902, 72.2818],
    ['Jhang', 31.2698, 72.3169],
    ['Jhelum', 32.9345, 73.731],
    ['Kabirwala', 30.4047, 71.8627],
    ['Kahror Pakka', 29.6243, 71.9144],
    ['Kahuta', 33.5918, 73.3874],
    ['Kallar Syedan', 33.4158, 73.3803],
    ['Kamalia', 30.7271, 72.6461],
    ['Kamoke', 31.9753, 74.223, 'kamoki'],
    ['Kamra', 33.855, 72.3942],
    ['Kasur', 31.1187, 74.4502],
    ['Khanewal', 30.3017, 71.9321],
    ['Khanpur', 28.6474, 70.6569],
    ['Kharian', 32.8161, 73.887],
    ['Khushab', 32.2967, 72.3525],
    ['Kot Addu', 30.4691, 70.967],
    ['Kot Momin', 32.1884, 73.0299, 'kot mumin'],
    ['Lala Musa', 32.7014, 73.9575],
    ['Layyah', 30.9613, 70.939],
    ['Liaquatpur', 28.939, 70.9489],
    ['Lodhran', 29.5339, 71.6324],
    ['Mailsi', 29.8012, 72.174],
    ['Malakwal', 32.5545, 73.2127],
    ['Mandi Bahauddin', 32.587, 73.4912, 'mbdin'],
    ['Mian Channu', 30.4407, 72.3568, 'mian channun'],
    ['Mianwali', 32.5776, 71.5285],
    ['Muridke', 31.8026, 74.2577],
    ['Murree', 33.9084, 73.3903],
    ['Muzaffargarh', 30.0726, 71.1938],
    ['Nankana Sahib', 31.4501, 73.7065],
    ['Narowal', 32.102, 74.873],
    ['Noorpur Thal', 31.8794, 71.8999],
    ['Okara', 30.8103, 73.4515],
    ['Pakpattan', 30.3431, 73.3894],
    ['Pasrur', 32.2629, 74.6633],
    ['Pattoki', 31.0202, 73.8533],
    ['Phalia', 32.431, 73.579],
    ['Phool Nagar', 31.2024, 73.9486, 'bhai pheru'],
    ['Pind Dadan Khan', 32.5866, 73.0446],
    ['Pindi Bhattian', 31.8984, 73.2734],
    ['Pindi Gheb', 33.2409, 72.2648],
    ['Quaidabad', 32.3427, 71.8608],
    ['Rahim Yar Khan', 28.4199, 70.3034, 'ryk'],
    ['Raiwind', 31.249, 74.2153],
    ['Rajanpur', 29.1041, 70.3297],
    ['Renala Khurd', 30.8788, 73.5986],
    ['Sadiqabad', 28.3091, 70.1265],
    ['Sahiwal', 30.6659, 73.1019],
    ['Sambrial', 32.4783, 74.3534],
    ['Samundri', 31.0612, 72.9586],
    ['Sangla Hill', 31.7167, 73.3833],
    ['Sarai Alamgir', 32.9049, 73.7552],
    ['Sargodha', 32.0859, 72.6742],
    ['Shahkot', 31.5709, 73.4853],
    ['Shakargarh', 32.2636, 75.1601],
    ['Sharaqpur', 31.4612, 74.1009, 'sharqpur'],
    ['Sheikhupura', 31.7129, 73.9856, 'shekhupura'],
    ['Shorkot', 30.8351, 72.0759],
    ['Shujabad', 29.8809, 71.2934, 'shujaabad'],
    ['Sohawa', 33.1331, 73.4192],
    ['Talagang', 32.9277, 72.4159],
    ['Tandlianwala', 31.0336, 73.1327],
    ['Taunsa', 30.7036, 70.6505],
    ['Taxila', 33.7373, 72.8006],
    ['Toba Tek Singh', 30.9713, 72.4827, 'tts'],
    ['Vihari', 30.0445, 72.3556, 'vehari'],
    ['Wah Cantt', 33.7709, 72.7512, 'wah cantonment'],
    ['Wazirabad', 32.4432, 74.12],
    ['Yazman', 29.1212, 71.7446],
  ],
  'Sindh': [
    ['Badin', 24.656, 68.837],
    ['Dadu', 26.7303, 67.7769],
    ['Daharki', 28.0536, 69.7025],
    ['Ghotki', 28.0044, 69.3157],
    ['Hala', 25.8146, 68.422],
    ['Hyderabad', 25.3969, 68.3772],
    ['Jacobabad', 28.2819, 68.4376],
    ['Jamshoro', 25.4361, 68.2802],
    ['Kandhkot', 28.2457, 69.1797],
    ['Kashmor', 28.4326, 69.5836],
    ['Khairpur', 27.5295, 68.7592],
    ['Kotri', 25.3657, 68.3083],
    ['Larkana', 27.559, 68.212],
    ['Matiari', 25.5971, 68.4467],
    ['Mirpur Khas', 25.5276, 69.0126],
    ['Mithi', 24.737, 69.7971],
    ['Moro', 26.6632, 68.0002],
    ['Naushahro Feroze', 26.8401, 68.1226],
    ['Nawabshah', 26.2394, 68.4037, 'shaheed benazirabad'],
    ['Rohri', 27.692, 68.895],
    ['Sanghar', 26.0469, 68.9492],
    ['Shahdadkot', 27.8473, 67.9068],
    ['Shahdadpur', 25.9254, 68.6228],
    ['Shikarpur', 27.9556, 68.6382],
    ['Sukkur', 27.7032, 68.8589],
    ['Tando Adam', 25.7682, 68.662],
    ['Tando Allahyar', 25.4605, 68.7174],
    ['Tando Muhammad Khan', 25.1238, 68.5368],
    ['Thatta', 24.7475, 67.9235],
    ['Umerkot', 25.3633, 69.7418, 'umarkot'],
  ],
  'Khyber Pakhtunkhwa': [
    ['Abbottabad', 34.1463, 73.2117],
    ['Bannu', 32.9853, 70.604],
    ['Batkhela', 34.6178, 71.9725],
    ['Battagram', 34.6772, 73.0233],
    ['Charsadda', 34.1482, 71.7406],
    ['Chitral', 35.8518, 71.7864],
    ['Dera Ismail Khan', 31.8313, 70.9017, 'di khan'],
    ['Dir, Upper Dir', 35.2074, 71.8768, 'dir upper'],
    ['Hangu', 33.532, 71.0595],
    ['Haripur', 33.9978, 72.9349],
    ['Havelian', 34.0535, 73.1599],
    ['Karak', 33.1163, 71.0935],
    ['Khar, Bajaur', 34.7361, 71.5274],
    ['Kohat', 33.582, 71.4493],
    ['Lakki Marwat', 32.6072, 70.9123],
    ['Mansehra', 34.3302, 73.1968],
    ['Mardan', 34.1979, 72.0496],
    ['Mingora, Swat', 34.7795, 72.3627],
    ['Nowshera', 33.9983, 71.9983, 'noshera'],
    ['Parachinar', 33.8997, 70.1001],
    ['Risalpur', 34.0605, 71.9928],
    ['Swabi', 34.1202, 72.4698],
    ['Tank', 32.2171, 70.3832],
    ['Timergara, Lower Dir', 34.8266, 71.8442, 'dir lower'],
    ['Topi', 34.0703, 72.6215],
  ],
  'Balochistan': [
    ['Chaman', 30.9177, 66.4526],
    ['Dera Murad Jamali', 28.5466, 68.2231],
    ['Gwadar', 25.1216, 62.3254],
    ['Hub', 25.0255, 66.8853],
    ['Kalat', 29.0266, 66.5936],
    ['Khuzdar', 27.8119, 66.611],
    ['Loralai', 30.3705, 68.5979],
    ['Mastung', 29.7997, 66.8455],
    ['Panjgur', 26.9719, 64.0946],
    ['Pishin', 30.5818, 66.9941],
    ['Sibi', 29.543, 67.8773],
    ['Turbat', 26.0012, 63.0485],
    ['Zhob', 31.3408, 69.4493],
    ['Ziarat', 30.3824, 67.7256],
  ],
  'Azad Kashmir': [
    ['Bagh', 33.9811, 73.7761],
    ['Bhimber', 32.9746, 74.0785],
    ['Kotli', 33.5184, 73.9022],
    ['Mirpur, Azad Kashmir', 33.1478, 73.7519],
    ['Muzaffarabad', 34.37, 73.4708],
    ['Rawalakot', 33.8578, 73.7604],
  ],
  'Gilgit-Baltistan': [
    ['Gilgit', 35.9187, 74.3124],
    ['Hunza', 36.3269, 74.6614],
    ['Skardu', 35.2979, 75.6337],
  ],
};

const CITY_REGIONS = {
  karachi: 'Sindh', islamabad: 'Islamabad Capital Territory', peshawar: 'Khyber Pakhtunkhwa', quetta: 'Balochistan',
}; // the others are in Punjab
const CITY_ALIASES = { islamabad: 'isb', karachi: 'khi', rawalpindi: 'pindi', lahore: 'lhr' };

/** Every searchable place; the ten cities come first and carry their slug. */
export const PLACES = [
  ...CITIES.map(({ slug, name, lat, lng }) => ({
    name, slug, lat, lng, country: 'PK', region: CITY_REGIONS[slug] || 'Punjab', alias: CITY_ALIASES[slug] || '',
  })),
  ...Object.entries(TOWNS).flatMap(([region, towns]) =>
    towns.map(([name, lat, lng, alias = '']) => ({ name, lat, lng, country: 'PK', region, alias }))),
];

const plain = (s) => s.toLowerCase().replace(/[^a-z ]/g, '').trim();

/** Best matches for what was typed; the cities when nothing is typed. */
export function searchPlaces(query, limit = 10) {
  const q = plain(query);
  if (!q) return query.trim() ? [] : PLACES.slice(0, limit);
  const rank = (p) => {
    const name = plain(p.name);
    if (name.startsWith(q)) return 0;
    if (name.includes(` ${q}`)) return 1;
    if (p.alias.startsWith(q)) return 2;
    return q.length > 2 && name.includes(q) ? 3 : -1;
  };
  return PLACES
    .map((p) => ({ p, r: rank(p) }))
    .filter(({ r }) => r >= 0)
    .sort((a, b) => a.r - b.r)
    .slice(0, limit)
    .map(({ p }) => p);
}

/** The listed place with this name, for a detected location. */
export const findPlace = (name) => PLACES.find((p) => plain(p.name) === plain(name || ''));
