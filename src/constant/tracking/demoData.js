// DEMO ONLY. Every name, phone, plate and job here is made up for the
// Live Tracking showcase. Nothing is read from or written to the database.
// Field names (crewId, jobId, property, status) are picked to carry over to
// the real tracking system later.

// Same point as ContactMap.jsx: 146-61 107th Ave, Jamaica, NY 11435.
export const HQ = {
  name: "NYC Clean Team HQ",
  address: "146-61 107th Ave, Suite 1, Jamaica, NY 11435",
  coords: [-73.80472, 40.69253],
};

// Simulated minutes run this many times faster than real time.
export const SPEED_FACTOR = 20;

// Road waypoints from HQ to each site, [lng, lat]. Hand-traced along real
// roads (Van Wyck, LIE, Atlantic Ave, Queens Blvd) so no van crosses water.
// The East River leg of the Midtown route is the Queens-Midtown Tunnel.
const TO_VAN_WYCK_NORTH = [
  HQ.coords,
  [-73.8105, 40.6918],
  [-73.817, 40.6905],
  [-73.8215, 40.6955],
  [-73.8265, 40.703],
  [-73.8285, 40.7085],
  [-73.8305, 40.714],
];

const TO_ATLANTIC_AVE = [HQ.coords, [-73.8075, 40.6965], [-73.809, 40.701]];

const LIE_WEST = [
  [-73.8335, 40.728],
  [-73.8355, 40.7375],
  [-73.85, 40.7365],
  [-73.862, 40.735],
  [-73.8695, 40.734],
  [-73.889, 40.73],
  [-73.905, 40.7265],
  [-73.919, 40.7325],
  [-73.93, 40.7375],
];

export const JOBS = [
  {
    jobId: "JOB-24117",
    client: "Halvorsen & Pike LLP",
    property: "Office suite, 14th floor",
    service: "Nightly office cleaning",
    address: "425 Madison Ave, New York, NY 10017",
    borough: "Manhattan",
    onSiteMinutes: 150,
    route: [
      ...TO_VAN_WYCK_NORTH,
      ...LIE_WEST,
      [-73.944, 40.7435],
      [-73.9745, 40.747],
      [-73.9725, 40.752],
      [-73.9785, 40.7548],
    ],
  },
  {
    jobId: "JOB-24121",
    client: "Northstar Fulfillment",
    property: "Warehouse and loading dock",
    service: "Warehouse floor scrub",
    address: "47-10 Van Dam St, Long Island City, NY 11101",
    borough: "Queens",
    onSiteMinutes: 180,
    route: [...TO_VAN_WYCK_NORTH, ...LIE_WEST, [-73.933, 40.7385], [-73.9325, 40.7405]],
  },
  {
    jobId: "JOB-24126",
    client: "Fulton Street Outfitters",
    property: "Retail store, 2 floors",
    service: "Retail store cleaning",
    address: "445 Fulton St, Brooklyn, NY 11201",
    borough: "Brooklyn",
    onSiteMinutes: 120,
    route: [
      ...TO_ATLANTIC_AVE,
      [-73.8265, 40.6995],
      [-73.8535, 40.6915],
      [-73.87, 40.6825],
      [-73.9, 40.6785],
      [-73.93, 40.679],
      [-73.954, 40.681],
      [-73.9765, 40.6845],
      [-73.9845, 40.69],
      [-73.9868, 40.6908],
    ],
  },
  {
    jobId: "JOB-24130",
    client: "Golden Lotus Restaurant",
    property: "Kitchen and dining room",
    service: "Restaurant deep clean",
    address: "39-07 Main St, Flushing, NY 11354",
    borough: "Queens",
    onSiteMinutes: 120,
    route: [
      ...TO_VAN_WYCK_NORTH,
      [-73.8335, 40.728],
      [-73.8355, 40.7375],
      [-73.8395, 40.746],
      [-73.841, 40.756],
      [-73.835, 40.7578],
      [-73.8298, 40.759],
    ],
  },
  {
    jobId: "JOB-24133",
    client: "Parsons Family Medical",
    property: "Medical office, 6 exam rooms",
    service: "Medical office disinfection",
    address: "89-40 Van Wyck Expy, Jamaica, NY 11418",
    borough: "Queens",
    onSiteMinutes: 90,
    route: [...TO_ATLANTIC_AVE, [-73.816, 40.702], [-73.8205, 40.7008]],
  },
  {
    jobId: "JOB-24138",
    client: "Forest Hills Learning Academy",
    property: "School, classrooms and gym",
    service: "Day porter and restrooms",
    address: "108-25 Queens Blvd, Forest Hills, NY 11375",
    borough: "Queens",
    onSiteMinutes: 165,
    route: [...TO_VAN_WYCK_NORTH, [-73.837, 40.716], [-73.8445, 40.7205]],
  },
];

// offset staggers the crews so they are never all in the same stage.
export const CREWS = [
  { crewId: "crew-1", code: "C1", name: "Crew 1 · Manhattan", jobId: "JOB-24117", vehicle: "Ford Transit 250 · KZT-4821", offset: 0.05 },
  { crewId: "crew-2", code: "C2", name: "Crew 2 · LIC", jobId: "JOB-24121", vehicle: "Ram ProMaster · LBV-2210", offset: 0.38 },
  { crewId: "crew-3", code: "C3", name: "Crew 3 · Brooklyn", jobId: "JOB-24126", vehicle: "Ford Transit 150 · JHN-7734", offset: 0.62 },
  { crewId: "crew-4", code: "C4", name: "Crew 4 · Flushing", jobId: "JOB-24130", vehicle: "Chevy Express · KMR-5096", offset: 0.21 },
  { crewId: "crew-5", code: "C5", name: "Crew 5 · Jamaica", jobId: "JOB-24133", vehicle: "Nissan NV200 · HXP-3381", offset: 0.85 },
  { crewId: "crew-6", code: "C6", name: "Crew 6 · Forest Hills", jobId: "JOB-24138", vehicle: "Ford Transit 250 · LDC-6612", offset: 0.5 },
];

export const ROLES = ["Crew Lead", "Cleaner", "Porter"];
export const SHIFTS = ["Day 7am–3pm", "Evening 3pm–11pm", "Night 11pm–7am"];
export const EMPLOYEE_STATUSES = [
  { value: "active", label: "Active" },
  { value: "absent", label: "Absent" },
  { value: "off_duty", label: "Off duty" },
];

const e = (id, name, role, crewId, phone, shift, status = "active") => ({
  id,
  name,
  role,
  crewId,
  phone,
  shift,
  status,
});

export const SEED_EMPLOYEES = [
  e("EMP-1001", "Marisol Vega", "Crew Lead", "crew-1", "(718) 555-0142", SHIFTS[1]),
  e("EMP-1002", "Darnell Brooks", "Cleaner", "crew-1", "(347) 555-0198", SHIFTS[1]),
  e("EMP-1003", "Anika Sharma", "Cleaner", "crew-1", "(929) 555-0116", SHIFTS[1]),
  e("EMP-1004", "Tomasz Nowak", "Porter", "crew-1", "(718) 555-0175", SHIFTS[1], "absent"),
  e("EMP-1005", "Kwame Asante", "Crew Lead", "crew-2", "(347) 555-0123", SHIFTS[0]),
  e("EMP-1006", "Luis Ortega", "Cleaner", "crew-2", "(718) 555-0167", SHIFTS[0]),
  e("EMP-1007", "Yesenia Cruz", "Cleaner", "crew-2", "(929) 555-0184", SHIFTS[0]),
  e("EMP-1008", "Rashid Khan", "Porter", "crew-2", "(347) 555-0131", SHIFTS[0]),
  e("EMP-1009", "Grace O'Connell", "Crew Lead", "crew-3", "(718) 555-0109", SHIFTS[0]),
  e("EMP-1010", "Jamal Henderson", "Cleaner", "crew-3", "(347) 555-0152", SHIFTS[0]),
  e("EMP-1011", "Mei Lin Chen", "Cleaner", "crew-3", "(929) 555-0138", SHIFTS[0], "off_duty"),
  e("EMP-1012", "Andre Baptiste", "Crew Lead", "crew-4", "(718) 555-0190", SHIFTS[1]),
  e("EMP-1013", "Sofia Petrova", "Cleaner", "crew-4", "(347) 555-0127", SHIFTS[1]),
  e("EMP-1014", "Hector Ramirez", "Cleaner", "crew-4", "(718) 555-0163", SHIFTS[1]),
  e("EMP-1015", "Fatima Diallo", "Crew Lead", "crew-5", "(929) 555-0145", SHIFTS[0]),
  e("EMP-1016", "Ryan Doyle", "Cleaner", "crew-5", "(347) 555-0171", SHIFTS[0]),
  e("EMP-1017", "Priya Patel", "Cleaner", "crew-5", "(718) 555-0112", SHIFTS[0], "absent"),
  e("EMP-1018", "Carlos Mendoza", "Crew Lead", "crew-6", "(347) 555-0186", SHIFTS[0]),
  e("EMP-1019", "Keisha Williams", "Porter", "crew-6", "(718) 555-0158", SHIFTS[0]),
  e("EMP-1020", "Dmitri Volkov", "Cleaner", "crew-6", "(929) 555-0103", SHIFTS[0]),
  e("EMP-1021", "Ji-woo Park", "Porter", "crew-6", "(347) 555-0149", SHIFTS[0]),
  e("EMP-1022", "Samuel Mensah", "Cleaner", "", "(718) 555-0194", SHIFTS[2], "off_duty"),
  e("EMP-1023", "Lucia Fernandes", "Cleaner", "", "(929) 555-0177", SHIFTS[2], "off_duty"),
  e("EMP-1024", "Omar Haddad", "Porter", "", "(347) 555-0135", SHIFTS[1]),
];
