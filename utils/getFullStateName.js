const stateAbbreviations = {
    AL: "Alabama",
    AK: "Alaska",
    AZ: "Arizona",
    AR: "Arkansas",
    CA: "California",
    CO: "Colorado",
    CT: "Connecticut",
    DE: "Delaware",
    FL: "Florida",
    GA: "Georgia",
    HI: "Hawaii",
    ID: "Idaho",
    IL: "Illinois",
    IN: "Indiana",
    IA: "Iowa",
    KS: "Kansas",
    KY: "Kentucky",
    LA: "Louisiana",
    ME: "Maine",
    MD: "Maryland",
    MA: "Massachusetts",
    MI: "Michigan",
    MN: "Minnesota",
    MS: "Mississippi",
    MO: "Missouri",
    MT: "Montana",
    NE: "Nebraska",
    NV: "Nevada",
    NH: "New Hampshire",
    NJ: "New Jersey",
    NM: "New Mexico",
    NY: "New York",
    NC: "North Carolina",
    ND: "North Dakota",
    OH: "Ohio",
    OK: "Oklahoma",
    OR: "Oregon",
    PA: "Pennsylvania",
    RI: "Rhode Island",
    SC: "South Carolina",
    SD: "South Dakota",
    TN: "Tennessee",
    TX: "Texas",
    UT: "Utah",
    VT: "Vermont",
    VA: "Virginia",
    WA: "Washington",
    WV: "West Virginia",
    WI: "Wisconsin",
    WY: "Wyoming"
  };

  const getFullStateName = function (location) {
   
    if (!location) {
      console.warn('⚠️ getFullStateName: Missing page or location.');
      return '';
    }
  
    // Trim and grab the last 2 letters
    const trimmed = location.trim();
    const lastTwo = trimmed.slice(-2).toUpperCase(); // e.g., "TX"
  
    const fullStateName = stateAbbreviations[lastTwo];
  
    if (!fullStateName) {
      console.warn(`⚠️ getFullStateName: Unknown state abbreviation "${lastTwo}" in "${location}"`);
      return '';
    }
  
    return fullStateName;
  };
  

  /* THE MAP ITSELF, EXPORTED SINCE 10 DECEMBER. Lead Scout stores a city as
   * DataForSEO wants it — "Houston,Texas,United States" — and the batch
   * wants "Houston, TX", so something has to turn a state NAME back into a
   * code. A second list of fifty states is a second list to get wrong. */
  module.exports = { getFullStateName, stateAbbreviations };
  