import $L from '../../services/i18n.js'
import { rtl } from './mirror.js'

// Horizon's own words. The Arabic is here rather than in resources/ar, whose files come back from the
// translators and are overwritten.
const AR = {
  Home: 'الرئيسية',
  Search: 'بحث',
  Movies: 'أفلام',
  Shows: 'مسلسلات',
  Anime: 'أنمي',
  Requests: 'الطلبات',
  Settings: 'الإعدادات',
  More: 'المزيد',
  'Switch profile': 'تبديل الحساب',
  'Surprise me': 'فاجئني',
  Calendar: 'التقويم',
  'Now Playing': 'يُعرض الآن',
  'Continue watching': 'متابعة المشاهدة',
  'Recently added': 'أضيف حديثًا',
  'Films under two hours': 'أفلام أقل من ساعتين',
  Resume: 'متابعة',
  Play: 'تشغيل',
  'Start over': 'من البداية',
  'Audio and subtitles': 'الصوت والترجمة',
  'Add to favourites': 'إضافة إلى المفضلة',
  'In favourites': 'في المفضلة',
  Trailer: 'الإعلان',
  'More from your library': 'المزيد من مكتبتك',
  Episodes: 'الحلقات',
  Seasons: 'المواسم',
  Cast: 'الممثلون',
  Series: 'مسلسل',
  Sunrise: 'الشروق',
  Sunset: 'الغروب',
  clear: 'صافٍ في عمّان',
  cloud: 'غائم جزئيًا في عمّان',
  overcast: 'غائم في عمّان',
  rain: 'مطر في عمّان',
  storm: 'عاصفة رعدية في عمّان',
  snow: 'ثلج في عمّان',
  fog: 'ضباب في عمّان',
  dust: 'غبار في عمّان',
  'Nothing here yet': 'لا يوجد شيء هنا بعد',
}
const GENRES = {
  Action: 'حركة',
  'Action & Adventure': 'حركة ومغامرة',
  Adventure: 'مغامرة',
  Animation: 'رسوم متحركة',
  Comedy: 'كوميديا',
  Crime: 'جريمة',
  Documentary: 'وثائقي',
  Drama: 'دراما',
  Family: 'عائلي',
  Fantasy: 'فانتازيا',
  History: 'تاريخ',
  Horror: 'رعب',
  Kids: 'أطفال',
  Music: 'موسيقى',
  Mystery: 'غموض',
  Romance: 'رومانسية',
  'Sci-Fi & Fantasy': 'خيال علمي وفانتازيا',
  'Science Fiction': 'خيال علمي',
  Thriller: 'إثارة',
  War: 'حرب',
  'War & Politics': 'حرب وسياسة',
}
const EN = {
  clear: 'Clear in Amman',
  cloud: 'Partly cloudy in Amman',
  overcast: 'Cloudy in Amman',
  rain: 'Rain in Amman',
  storm: 'Thunderstorm in Amman',
  snow: 'Snow in Amman',
  fog: 'Fog in Amman',
  dust: 'Dust in Amman',
}
const ar = () => rtl() && AR
export const word = (key) => (ar() && AR[key]) || EN[key] || $L(key)

// 12-hour, with Latin digits in both languages, like Couch TV.
export const clockParts = (ms) => {
  const d = new Date(ms)
  const h = d.getHours()
  return { time: `${h % 12 || 12}:${('0' + d.getMinutes()).slice(-2)}`, half: ar() ? (h < 12 ? 'ص' : 'م') : h < 12 ? 'AM' : 'PM' }
}
export const clockText = (ms) => {
  const c = clockParts(ms)
  return `${c.time} ${c.half}`
}

const DAYS = [
  ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
]
const MONTHS = [
  ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'],
]
export const dayText = (ms) => {
  const d = new Date(ms)
  const i = ar() ? 1 : 0
  return `${DAYS[i][d.getDay()]} ${d.getDate()} ${MONTHS[i][d.getMonth()]}`
}

// Arabic counts one and two in the word itself, and three to ten take the plural.
const arCount = (n, one, two, few) => (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${one}`)
export const durationText = (minutes) => {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (ar()) return [h ? arCount(h, 'ساعة', 'ساعتان', 'ساعات') : '', m ? arCount(m, 'دقيقة', 'دقيقتان', 'دقائق') : ''].filter(Boolean).join(' و')
  return [h ? `${h} hr` : '', m ? `${m} min` : ''].filter(Boolean).join(' ')
}
export const leftText = (minutes) => (ar() ? `بقي ${durationText(minutes)}` : `${durationText(minutes)} left`)
export const endsText = (ms) => (ar() ? `ينتهي ${clockText(ms)}` : `Ends at ${clockText(ms)}`)
export const episodeText = (season, episode) => {
  if (ar()) return [season != null && `الموسم ${season}`, episode != null && `الحلقة ${episode}`].filter(Boolean).join('، ')
  return [season != null && `Season ${season}`, episode != null && `${season != null ? 'episode' : 'Episode'} ${episode}`].filter(Boolean).join(', ')
}
export const genresText = (names) => (ar() ? names.map((g) => GENRES[g] || g).join('، ') : names.join(', '))

const ROWS = {
  resume: 'Continue watching',
  'continue-nextup': 'Continue watching',
  'recently-added': 'Recently added',
  'short-films': 'Films under two hours',
}
// A row's name on the strip, the same while it loads. '' for a row of another look.
export const rowName = (row) => {
  const name = ROWS[row.id.replace(/^ph-/, '')]
  return name ? word(name) : ''
}
