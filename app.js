const DEFAULT_LOCATION = {
  label: "Atlanta, GA",
  latitude: 33.749,
  longitude: -84.388,
};

const EVENTS = [
  {
    name: "Saturday Makers Market",
    category: "Market",
    description: "Local artists, food stalls, and handmade gifts in an open-air market.",
    venue: "Ponce City Market",
    city: "Atlanta, GA",
    date: "Today",
    time: "10:00 AM",
    latitude: 33.7726,
    longitude: -84.3653,
    url: "https://discoveratlanta.com/events/",
  },
  {
    name: "Live Jazz on the Lawn",
    category: "Music",
    description: "A relaxed outdoor jazz set with picnic seating and local performers.",
    venue: "Piedmont Park",
    city: "Atlanta, GA",
    date: "Tonight",
    time: "7:30 PM",
    latitude: 33.7851,
    longitude: -84.3738,
    url: "https://discoveratlanta.com/events/",
  },
  {
    name: "Community 5K and Fun Run",
    category: "Fitness",
    description: "A beginner-friendly neighborhood run with music and refreshments afterward.",
    venue: "Atlanta BeltLine Eastside Trail",
    city: "Atlanta, GA",
    date: "Tomorrow",
    time: "8:00 AM",
    latitude: 33.7615,
    longitude: -84.3612,
    url: "https://beltline.org/events/",
  },
  {
    name: "Family Storytime",
    category: "Family",
    description: "Books, songs, and simple crafts for children and caregivers.",
    venue: "Central Library",
    city: "Atlanta, GA",
    date: "Tomorrow",
    time: "11:00 AM",
    latitude: 33.7574,
    longitude: -84.3897,
    url: "https://www.fulcolibrary.org/events/",
  },
  {
    name: "Food Truck Friday",
    category: "Food",
    description: "Rotating food trucks, lawn games, and live acoustic music downtown.",
    venue: "Woodruff Park",
    city: "Atlanta, GA",
    date: "Friday",
    time: "5:00 PM",
    latitude: 33.755,
    longitude: -84.3892,
    url: "https://discoveratlanta.com/events/",
  },
  {
    name: "Tech Meetup: Build Night",
    category: "Tech",
    description: "Bring a laptop and work alongside other builders, designers, and founders.",
    venue: "Tech Square",
    city: "Atlanta, GA",
    date: "Wednesday",
    time: "6:00 PM",
    latitude: 33.7769,
    longitude: -84.3884,
    url: "https://www.meetup.com/find/?location=us--ga--Atlanta&source=EVENTS",
  },
  {
    name: "Museum After Hours",
    category: "Arts",
    description: "Evening gallery access with a curator talk and refreshments.",
    venue: "High Museum of Art",
    city: "Atlanta, GA",
    date: "Thursday",
    time: "6:30 PM",
    latitude: 33.7901,
    longitude: -84.3857,
    url: "https://high.org/events/",
  },
  {
    name: "Neighborhood Cleanup",
    category: "Volunteer",
    description: "Help tidy shared spaces and meet neighbors over coffee afterward.",
    venue: "Historic Fourth Ward Park",
    city: "Atlanta, GA",
    date: "Saturday",
    time: "9:00 AM",
    latitude: 33.7688,
    longitude: -84.3654,
    url: "https://www.handsonatlanta.org/",
  },
];

const CITY_LOCATIONS = {
  "atlanta": DEFAULT_LOCATION,
  "atlanta, ga": DEFAULT_LOCATION,
};

const state = {
  location: DEFAULT_LOCATION,
  radius: 15,
  category: "all",
  search: "",
};

const eventsGrid = document.querySelector("#eventsGrid");
const statusText = document.querySelector("#statusText");
const radiusInput = document.querySelector("#radiusInput");
const radiusValue = document.querySelector("#radiusValue");
const categoryFilter = document.querySelector("#categoryFilter");
const searchInput = document.querySelector("#searchInput");
const useLocationButton = document.querySelector("#useLocationButton");
const resetButton = document.querySelector("#resetButton");
const emptyState = document.querySelector("#emptyState");
const countText = document.querySelector("#countText");

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

function distanceInMiles(from, to) {
  const earthRadiusMiles = 3958.8;
  const latDelta = toRadians(to.latitude - from.latitude);
  const lonDelta = toRadians(to.longitude - from.longitude);
  const fromLat = toRadians(from.latitude);
  const toLat = toRadians(to.latitude);

  const haversine =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(fromLat) * Math.cos(toLat) * Math.sin(lonDelta / 2) ** 2;

  return 2 * earthRadiusMiles * Math.asin(Math.sqrt(haversine));
}

function uniqueCategories() {
  return [...new Set(EVENTS.map((event) => event.category))].sort();
}

function eventMatchesSearch(event) {
  if (!state.search) {
    return true;
  }

  const searchableText = [
    event.name,
    event.category,
    event.description,
    event.venue,
    event.city,
  ]
    .join(" ")
    .toLowerCase();

  return searchableText.includes(state.search.toLowerCase());
}

function getFilteredEvents() {
  return EVENTS.map((event) => ({
    ...event,
    distance: distanceInMiles(state.location, event),
  }))
    .filter((event) => event.distance <= state.radius)
    .filter((event) => state.category === "all" || event.category === state.category)
    .filter(eventMatchesSearch)
    .sort((a, b) => a.distance - b.distance || a.name.localeCompare(b.name));
}

function renderCategories() {
  uniqueCategories().forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.append(option);
  });
}

function renderEvents() {
  const filteredEvents = getFilteredEvents();
  eventsGrid.innerHTML = "";
  emptyState.hidden = filteredEvents.length > 0;
  countText.textContent = `${filteredEvents.length} event${filteredEvents.length === 1 ? "" : "s"} found`;

  filteredEvents.forEach((event) => {
    const card = document.createElement("article");
    card.className = "event-card";

    const header = document.createElement("div");
    header.className = "event-card__header";

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = event.category;

    const distance = document.createElement("span");
    distance.textContent = `${event.distance.toFixed(1)} mi`;

    header.append(tag, distance);

    const title = document.createElement("h3");
    title.textContent = event.name;

    const description = document.createElement("p");
    description.textContent = event.description;

    const meta = document.createElement("dl");
    meta.className = "event-meta";
    meta.append(
      createMetaItem("When", `${event.date} at ${event.time}`),
      createMetaItem("Where", `${event.venue}, ${event.city}`),
    );

    const link = document.createElement("a");
    link.className = "event-link";
    link.href = event.url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = "Event source";

    card.append(header, title, description, meta, link);
    eventsGrid.append(card);
  });
}

function createMetaItem(term, detail) {
  const wrapper = document.createElement("div");
  const dt = document.createElement("dt");
  const dd = document.createElement("dd");

  dt.textContent = term;
  dd.textContent = detail;
  wrapper.append(dt, dd);

  return wrapper;
}

function updateStatus(message) {
  statusText.textContent = message;
}

function setLocation(location) {
  state.location = location;
  updateStatus(`Showing events near ${location.label}`);
  renderEvents();
}

function setSearch(value) {
  const search = value.trim();
  const cityLocation = CITY_LOCATIONS[search.toLowerCase()];

  state.search = search;

  if (cityLocation) {
    state.search = "";
    setLocation(cityLocation);
    return;
  }

  renderEvents();
}

function requestCurrentLocation() {
  if (!navigator.geolocation) {
    updateStatus("Your browser does not support location access, so sample Atlanta events are shown.");
    return;
  }

  useLocationButton.disabled = true;
  updateStatus("Requesting your location...");

  navigator.geolocation.getCurrentPosition(
    (position) => {
      useLocationButton.disabled = false;
      setLocation({
        label: "your current location",
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    },
    () => {
      useLocationButton.disabled = false;
      updateStatus("Location access was not available, so sample Atlanta events are shown.");
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000,
    },
  );
}

radiusInput.addEventListener("input", (event) => {
  state.radius = Number(event.target.value);
  radiusValue.textContent = state.radius;
  renderEvents();
});

categoryFilter.addEventListener("change", (event) => {
  state.category = event.target.value;
  renderEvents();
});

searchInput.addEventListener("input", (event) => {
  setSearch(event.target.value);
});

useLocationButton.addEventListener("click", requestCurrentLocation);

resetButton.addEventListener("click", () => {
  state.radius = 15;
  state.category = "all";
  state.search = "";
  radiusInput.value = state.radius;
  radiusValue.textContent = state.radius;
  categoryFilter.value = state.category;
  searchInput.value = state.search;
  setLocation(DEFAULT_LOCATION);
});

renderCategories();
setLocation(DEFAULT_LOCATION);
