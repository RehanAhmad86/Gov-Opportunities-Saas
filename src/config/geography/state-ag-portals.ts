export interface StateAgPortalEntry {
  state: string;
  stateName: string;
  agencyName: string;
  agPortalUrl: string;
  usdaStateOfficeUrl: string;
  sareRegion: "Northeast" | "North Central" | "Southern" | "Western";
  sareUrl: string;
  phone: string;
  city: string;
}

const NE = new Set(["CT", "DE", "DC", "ME", "MD", "MA", "NH", "NJ", "NY", "PA", "RI", "VT", "WV"]);
const NC = new Set(["IL", "IN", "IA", "KS", "MI", "MN", "MO", "NE", "ND", "OH", "SD", "WI"]);
const S = new Set(["AL", "AR", "FL", "GA", "KY", "LA", "MS", "NC", "OK", "SC", "TN", "TX", "VA"]);

function getSareInfo(st: string): {
  sareRegion: StateAgPortalEntry["sareRegion"];
  sareUrl: string;
} {
  if (NE.has(st)) return { sareRegion: "Northeast", sareUrl: "https://northeast.sare.org/" };
  if (NC.has(st)) return { sareRegion: "North Central", sareUrl: "https://northcentral.sare.org/" };
  if (S.has(st)) return { sareRegion: "Southern", sareUrl: "https://southern.sare.org/" };
  return { sareRegion: "Western", sareUrl: "https://western.sare.org/" };
}

const RAW_STATE_AG: Array<{
  state: string;
  stateName: string;
  agencyName: string;
  agPortalUrl: string;
  phone: string;
  city: string;
}> = [
  { state: "AL", stateName: "Alabama", agencyName: "Alabama Department of Agriculture & Industries", agPortalUrl: "https://agi.alabama.gov/", phone: "334-240-7100", city: "Montgomery" },
  { state: "AK", stateName: "Alaska", agencyName: "Alaska Division of Agriculture", agPortalUrl: "https://dnr.alaska.gov/ag/", phone: "907-745-7200", city: "Palmer" },
  { state: "AZ", stateName: "Arizona", agencyName: "Arizona Department of Agriculture", agPortalUrl: "https://agriculture.az.gov/", phone: "602-542-4373", city: "Phoenix" },
  { state: "AR", stateName: "Arkansas", agencyName: "Arkansas Department of Agriculture", agPortalUrl: "https://www.agriculture.arkansas.gov/", phone: "501-225-1598", city: "Little Rock" },
  { state: "CA", stateName: "California", agencyName: "California Department of Food and Agriculture (CDFA)", agPortalUrl: "https://www.cdfa.ca.gov/grants/", phone: "916-654-0466", city: "Sacramento" },
  { state: "CO", stateName: "Colorado", agencyName: "Colorado Department of Agriculture", agPortalUrl: "https://ag.colorado.gov/", phone: "303-869-9000", city: "Broomfield" },
  { state: "CT", stateName: "Connecticut", agencyName: "Connecticut Department of Agriculture", agPortalUrl: "https://portal.ct.gov/doag", phone: "860-713-2500", city: "Hartford" },
  { state: "DE", stateName: "Delaware", agencyName: "Delaware Department of Agriculture", agPortalUrl: "https://agriculture.delaware.gov/", phone: "302-698-4500", city: "Dover" },
  { state: "DC", stateName: "District of Columbia", agencyName: "DC Department of Energy & Environment — Urban Ag & Soil", agPortalUrl: "https://doee.dc.gov/", phone: "202-535-2600", city: "Washington" },
  { state: "FL", stateName: "Florida", agencyName: "Florida Department of Agriculture & Consumer Services (FDACS)", agPortalUrl: "https://www.fdacs.gov/", phone: "800-435-7352", city: "Tallahassee" },
  { state: "GA", stateName: "Georgia", agencyName: "Georgia Department of Agriculture", agPortalUrl: "https://agr.georgia.gov/", phone: "404-656-3600", city: "Atlanta" },
  { state: "HI", stateName: "Hawaii", agencyName: "Hawaii Department of Agriculture", agPortalUrl: "https://hdoa.hawaii.gov/", phone: "808-973-9560", city: "Honolulu" },
  { state: "ID", stateName: "Idaho", agencyName: "Idaho State Department of Agriculture", agPortalUrl: "https://agri.idaho.gov/", phone: "208-332-8500", city: "Boise" },
  { state: "IL", stateName: "Illinois", agencyName: "Illinois Department of Agriculture", agPortalUrl: "https://agr.illinois.gov/", phone: "217-782-2172", city: "Springfield" },
  { state: "IN", stateName: "Indiana", agencyName: "Indiana State Department of Agriculture (ISDA)", agPortalUrl: "https://www.in.gov/isda/", phone: "317-232-8770", city: "Indianapolis" },
  { state: "IA", stateName: "Iowa", agencyName: "Iowa Department of Agriculture & Land Stewardship", agPortalUrl: "https://iowaagriculture.gov/", phone: "515-281-5321", city: "Des Moines" },
  { state: "KS", stateName: "Kansas", agencyName: "Kansas Department of Agriculture", agPortalUrl: "https://www.agriculture.ks.gov/", phone: "785-564-6700", city: "Manhattan" },
  { state: "KY", stateName: "Kentucky", agencyName: "Kentucky Department of Agriculture", agPortalUrl: "https://www.kyagr.com/", phone: "502-573-0282", city: "Frankfort" },
  { state: "LA", stateName: "Louisiana", agencyName: "Louisiana Department of Agriculture & Forestry", agPortalUrl: "https://www.ldaf.la.gov/", phone: "225-922-1234", city: "Baton Rouge" },
  { state: "ME", stateName: "Maine", agencyName: "Maine Department of Agriculture, Conservation & Forestry", agPortalUrl: "https://www.maine.gov/dacf/", phone: "207-287-3200", city: "Augusta" },
  { state: "MD", stateName: "Maryland", agencyName: "Maryland Department of Agriculture", agPortalUrl: "https://mda.maryland.gov/", phone: "410-841-5700", city: "Annapolis" },
  { state: "MA", stateName: "Massachusetts", agencyName: "Massachusetts Department of Agricultural Resources (MDAR)", agPortalUrl: "https://www.mass.gov/orgs/massachusetts-department-of-agricultural-resources", phone: "617-626-1700", city: "Boston" },
  { state: "MI", stateName: "Michigan", agencyName: "Michigan Department of Agriculture & Rural Development (MDARD)", agPortalUrl: "https://www.michigan.gov/mdard", phone: "800-292-3939", city: "Lansing" },
  { state: "MN", stateName: "Minnesota", agencyName: "Minnesota Department of Agriculture (MDA Grants)", agPortalUrl: "https://www.mda.state.mn.us/", phone: "651-201-6000", city: "Saint Paul" },
  { state: "MS", stateName: "Mississippi", agencyName: "Mississippi Department of Agriculture & Commerce", agPortalUrl: "https://www.mdac.ms.gov/", phone: "601-359-1100", city: "Jackson" },
  { state: "MO", stateName: "Missouri", agencyName: "Missouri Department of Agriculture", agPortalUrl: "https://agriculture.mo.gov/", phone: "573-751-4211", city: "Jefferson City" },
  { state: "MT", stateName: "Montana", agencyName: "Montana Department of Agriculture", agPortalUrl: "https://agr.mt.gov/", phone: "406-444-3144", city: "Helena" },
  { state: "NE", stateName: "Nebraska", agencyName: "Nebraska Department of Agriculture", agPortalUrl: "https://nda.nebraska.gov/", phone: "402-471-2341", city: "Lincoln" },
  { state: "NV", stateName: "Nevada", agencyName: "Nevada Department of Agriculture", agPortalUrl: "https://agri.nv.gov/", phone: "775-353-3601", city: "Sparks" },
  { state: "NH", stateName: "New Hampshire", agencyName: "New Hampshire Department of Agriculture, Markets & Food", agPortalUrl: "https://www.agriculture.nh.gov/", phone: "603-271-3551", city: "Concord" },
  { state: "NJ", stateName: "New Jersey", agencyName: "New Jersey Department of Agriculture", agPortalUrl: "https://www.nj.gov/agriculture/", phone: "609-292-3976", city: "Trenton" },
  { state: "NM", stateName: "New Mexico", agencyName: "New Mexico Department of Agriculture", agPortalUrl: "https://nmdeptag.nmsu.edu/", phone: "575-646-3007", city: "Las Cruces" },
  { state: "NY", stateName: "New York", agencyName: "New York State Department of Agriculture & Markets", agPortalUrl: "https://agriculture.ny.gov/", phone: "800-554-4501", city: "Albany" },
  { state: "NC", stateName: "North Carolina", agencyName: "North Carolina Department of Agriculture & Consumer Services", agPortalUrl: "https://www.ncagr.gov/", phone: "919-707-3000", city: "Raleigh" },
  { state: "ND", stateName: "North Dakota", agencyName: "North Dakota Department of Agriculture", agPortalUrl: "https://www.ndda.nd.gov/", phone: "701-328-2231", city: "Bismarck" },
  { state: "OH", stateName: "Ohio", agencyName: "Ohio Department of Agriculture (H2Ohio & Grants)", agPortalUrl: "https://agri.ohio.gov/", phone: "614-728-6201", city: "Reynoldsburg" },
  { state: "OK", stateName: "Oklahoma", agencyName: "Oklahoma Department of Agriculture, Food & Forestry", agPortalUrl: "https://ag.ok.gov/", phone: "405-521-3864", city: "Oklahoma City" },
  { state: "OR", stateName: "Oregon", agencyName: "Oregon Department of Agriculture", agPortalUrl: "https://www.oregon.gov/oda/", phone: "503-986-4550", city: "Salem" },
  { state: "PA", stateName: "Pennsylvania", agencyName: "Pennsylvania Department of Agriculture (PA Farm Bill)", agPortalUrl: "https://www.pa.gov/agencies/pda", phone: "717-787-4737", city: "Harrisburg" },
  { state: "RI", stateName: "Rhode Island", agencyName: "Rhode Island DEM — Division of Agriculture", agPortalUrl: "https://dem.ri.gov/agriculture", phone: "401-222-2781", city: "Providence" },
  { state: "SC", stateName: "South Carolina", agencyName: "South Carolina Department of Agriculture", agPortalUrl: "https://agriculture.sc.gov/", phone: "803-734-2210", city: "Columbia" },
  { state: "SD", stateName: "South Dakota", agencyName: "South Dakota Department of Agriculture & Natural Resources", agPortalUrl: "https://danr.sd.gov/", phone: "605-773-5425", city: "Pierre" },
  { state: "TN", stateName: "Tennessee", agencyName: "Tennessee Department of Agriculture (TAEP Cost-Share)", agPortalUrl: "https://www.tn.gov/agriculture", phone: "615-837-5103", city: "Nashville" },
  { state: "TX", stateName: "Texas", agencyName: "Texas Department of Agriculture (TDA Grants)", agPortalUrl: "https://texasagriculture.gov/", phone: "512-463-7476", city: "Austin" },
  { state: "UT", stateName: "Utah", agencyName: "Utah Department of Agriculture & Food (UDAF)", agPortalUrl: "https://ag.utah.gov/", phone: "801-982-2200", city: "Salt Lake City" },
  { state: "VT", stateName: "Vermont", agencyName: "Vermont Agency of Agriculture, Food & Markets", agPortalUrl: "https://agriculture.vermont.gov/", phone: "802-828-2430", city: "Montpelier" },
  { state: "VA", stateName: "Virginia", agencyName: "Virginia Department of Agriculture & Consumer Services", agPortalUrl: "https://www.vdacs.virginia.gov/", phone: "804-786-3501", city: "Richmond" },
  { state: "WA", stateName: "Washington", agencyName: "Washington State Department of Agriculture (WSDA)", agPortalUrl: "https://agr.wa.gov/", phone: "360-902-1800", city: "Olympia" },
  { state: "WV", stateName: "West Virginia", agencyName: "West Virginia Department of Agriculture", agPortalUrl: "https://agriculture.wv.gov/", phone: "304-558-3550", city: "Charleston" },
  { state: "WI", stateName: "Wisconsin", agencyName: "Wisconsin Department of Agriculture (DATCP)", agPortalUrl: "https://datcp.wi.gov/", phone: "608-224-5012", city: "Madison" },
  { state: "WY", stateName: "Wyoming", agencyName: "Wyoming Department of Agriculture", agPortalUrl: "https://agriculture.wy.gov/", phone: "307-777-7321", city: "Cheyenne" },
];

export const STATE_AG_PORTALS: StateAgPortalEntry[] = RAW_STATE_AG.map((item) => {
  const { sareRegion, sareUrl } = getSareInfo(item.state);
  return {
    ...item,
    usdaStateOfficeUrl: `https://www.fsa.usda.gov/state-offices/${item.stateName
      .toLowerCase()
      .replace(/\s+/g, "-")}/index`,
    sareRegion,
    sareUrl,
  };
});
