import type { Room, Booking } from "./types";

export const rooms: Room[] = [
  { id: "r1", name: "Aurora Hall",     building: "North Wing",   capacity: 40, blocked: false },
  { id: "r2", name: "Beacon Room",     building: "Central Block", capacity: 20, blocked: false },
  { id: "r3", name: "Crescent Lab",    building: "South Wing",   capacity: 12, blocked: true  },
  { id: "r4", name: "Dawn Auditorium", building: "Central Block", capacity: 120, blocked: false },
];

export const bookings: Booking[] = [
  { id: "b1", roomId: "r1", start: 540,  end: 600,  label: "CS 101 Lecture" },
  { id: "b2", roomId: "r1", start: 720,  end: 780,  label: "Faculty Meeting" },
  { id: "b3", roomId: "r2", start: 600,  end: 660,  label: "Study Group" },
  { id: "b4", roomId: "r4", start: 480,  end: 540,  label: "Guest Seminar" },
];
