import dayjs from 'dayjs'
import updateLocale from 'dayjs/plugin/updateLocale.js'

/**
 * Element Plus date pickers take the first day of the week from the dayjs locale, which is Sunday
 * for 'en'. The attendance Week preset and the matrix start on Monday, so the calendars do too.
 */
export function startWeeksOnMonday() {
  dayjs.extend(updateLocale)
  dayjs.updateLocale('en', { weekStart: 1 })
}
