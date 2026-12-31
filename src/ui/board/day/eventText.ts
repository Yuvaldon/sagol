import { requestName, type CalendarEvent } from '@logic'
import { typeNameOf } from '../../modules/leaves/leaveText'

/** What an event says (D-536): what was asked for, by its reason or else its type; a turn at home, its type. */
export function eventText({ leave, type, request }: CalendarEvent): string {
  return request ? requestName(leave, typeNameOf(type)) : typeNameOf(type)
}
