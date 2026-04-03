export type EventSortKey =
  | "event_date_asc"
  | "event_date_desc"
  | "guests_count_asc"
  | "guests_count_desc"
  | "event_score_asc"
  | "event_score_desc"
  | "vc_percentage_asc"
  | "vc_percentage_desc"
  | "vc_count_asc"
  | "vc_count_desc"
  | "project_percentage_asc"
  | "project_percentage_desc"
  | "project_count_asc"
  | "project_count_desc"
  | "kol_percentage_asc"
  | "kol_percentage_desc"
  | "kol_count_asc"
  | "kol_count_desc"
  | "event_name_asc"
  | "event_name_desc"
  | "city_asc"
  | "city_desc"
  | "country_asc"
  | "country_desc";

export interface EventsFilters {
  searchTerm?: string;
  megaEventCalendarApiIds?: string;
  startDateGte?: string;
  startDateLte?: string;
  timezone?: string;
  guestsCountGte?: string;
  eventScoreGte?: string;
  eventCategory?: string;
  city?: string;
  hostName?: string;
}

export interface EventPerson {
  name: string;
  apiId?: string;
  avatarUrl?: string;
  twitterHandle?: string;
  website?: string;
  bioShort?: string;
}

export interface EventListItem {
  id: string;
  eventApiId: string;
  eventName: string;
  megaEventId?: string;
  megaEventName?: string;
  eventDate?: string;
  startDateTime?: string;
  endDateTime?: string;
  city?: string;
  country?: string;
  timezone?: string;
  guestsCount?: number;
  vcPercentage?: number;
  vcCount?: number;
  projectPercentage?: number;
  projectCount?: number;
  kolPercentage?: number;
  kolCount?: number;
  eventScore?: number;
  eventUrl?: string;
  eventCategory?: string;
  hosts?: EventPerson[];
  featuredGuests?: EventPerson[];
}

export interface EventsListPage {
  events: EventListItem[];
  start: number;
  limit: number;
  totalCount?: number;
  isMoreData: boolean;
  megaEventCount: number;
}

export interface EventsCountSummary {
  totalEvents?: number;
  totalMegaEvents?: number;
  totalGuests?: number;
  categoryCounts?: Record<string, number>;
  cityCounts?: Array<{
    city: string;
    eventCount: number;
  }>;
  dateKeys?: string[];
}
