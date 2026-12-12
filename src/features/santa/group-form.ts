import { utcToZoned } from '@/lib/datetime';
import type { Group } from './api';
import type { GroupForm } from './schema';

/** Dates must return to the organizer's IANA zone, not the device's zone. */
export function groupFormValues(group: Group): GroupForm {
  const exchange = group.exchange_at ? utcToZoned(group.exchange_at, group.timezone) : null;
  const deadline = group.signup_deadline ? utcToZoned(group.signup_deadline, group.timezone) : null;
  return {
    name: group.name, celebration_id: group.celebration_id ?? '',
    budget_min: group.budget_min == null ? '' : String(group.budget_min),
    budget_max: group.budget_max_note ?? (group.budget_max == null ? '' : String(group.budget_max)), currency: group.currency,
    timezone: group.timezone, exchange_date: exchange?.date ?? '', exchange_time: exchange?.time ?? '',
    deadline_date: deadline?.date ?? '', deadline_time: deadline?.time ?? '',
  };
}