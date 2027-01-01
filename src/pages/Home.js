import React, { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { doc, collection, query, where, getDoc, getDocs, onSnapshot, updateDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useWeather } from "../contexts/WeatherContext";
import packageJson from '../../package.json';
import { useThemeToggle } from "../contexts/ThemeToggleContext";
import { getTheme } from "../theme";
import { useBackground } from "../contexts/BackgroundContext";
import placesData from "../data/data.json";
import { Search } from "../icons";
import FloatingSearch from "../elements/FloatingSearch";
import { HomeSkullLoader, PlacesGridSkullLoader } from "../components/loaders/SkullSkeletonLoader";
import {
  Typography,
  Container,
  Box,
  Grid,
  Card,
  ThemeProvider,
  Button,
  IconButton,
  SwipeableDrawer,
  useTheme,
  useMediaQuery,
  keyframes,
} from "@mui/material";
import BetaAccessGuard from "../components/BetaAccessGuard";
import Notifications from "../elements/Notifications";

// Icons for Quick Actions & Buttons
import CompassIcon from "@mui/icons-material/ExploreOutlined";
import ReceiptIcon from "@mui/icons-material/ReceiptLongOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import NoteAltOutlinedIcon from "@mui/icons-material/NoteAltOutlined";
import PersonAddAltOutlinedIcon from "@mui/icons-material/PersonAddAltOutlined";
import GpsFixedOutlinedIcon from "@mui/icons-material/GpsFixedOutlined";
import MoreHorizOutlinedIcon from "@mui/icons-material/MoreHorizOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

// Import our new home components
import WeatherWidget from "../components/home_components/WeatherWidget";
import AQIWidget from "../components/home_components/AQIWidget";
import OngoingTripsAlerts from "../components/home_components/OngoingTripsAlerts";
import UpcomingTripsAlerts from "../components/home_components/UpcomingTripsAlerts";
// import YourTrips from "../components/home_components/YourTrips";
import RemindersGlimpse from "../components/home_components/RemindersGlimpse";
import ExploreAndTripsDashboard from "../components/home_components/ExploreAndTripsDashboard";
import SavedTripsView from "../components/home_components/SavedTripsView";
import AirbnbSearchBar from "../components/home_components/AirbnbSearchBar";
import RotatingSearchButton from "../components/home_components/RotatingSearchButton";
import FeaturedPlaces from "../components/home_components/FeaturedPlaces";
import YourTripsHorizontalScroll from "../components/home_components/YourTripsHorizontalScroll";
import ExplorePlacesGrid from "../components/home_components/ExplorePlacesGrid";
import V3UpdateShowcase, { V3UpdateReopenPill } from "../components/home_components/V3UpdateShowcase";
import { drawerBackdropSx, drawerPaperSx, glassIconBtnSx, DrawerHandle } from "../theme/designSystem"; 

const WEATHER_STORAGE_KEY = "bunkmate_weather";
const WEATHER_API_KEY = process.env.REACT_APP_OPENWEATHER_API_KEY || "c5298240cb3e71775b479a32329803ab";
const VAPID_PUBLIC_KEY_URL = "https://app.bunkmates.xyz/vapid_public_key";
const SAVE_SUBSCRIPTION_URL = "https://app.bunkmates.xyz/save_subscription";
const CPCB_URL = `https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69?api-key=579b464db66ec23bdd0000011c04ccafb50742ba6a0a7d5e22aa498e&format=json&limit=1000`;

// Helper to recursively convert Firestore Timestamps to JS Dates
function convertTimestamps(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return obj;
  if (typeof obj.seconds === 'number' && typeof obj.nanoseconds === 'number') {
    return new Date(obj.seconds * 1000);
  }
  if (typeof obj.toDate === 'function') {
    return obj.toDate();
  }
  if (Array.isArray(obj)) {
    return obj.map(convertTimestamps);
  }
  const cloned = {};
  for (const key of Object.keys(obj)) {
    cloned[key] = convertTimestamps(obj[key]);
  }
  return cloned;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  if (hour >= 17 && hour < 21) return "Good Evening";
  return "Good Night";
}

function getDefaultTripIndex(trips) {
  const now = new Date();
  let ongoing = null, upcoming = null, upcomingDate = null;
  trips.forEach((trip, idx) => {
    const start = new Date(trip.startDate || trip.date);
    const end = new Date(trip.endDate || trip.date);
    if (start <= now && now <= end) ongoing = idx;
    else if (start > now && (!upcomingDate || start < upcomingDate)) {
      upcoming = idx;
      upcomingDate = start;
    }
  });
  if (ongoing !== null) return ongoing;
  if (upcoming !== null) return upcoming;
  return 0;
}

const fadeIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

function inferPriority(start) {
  const diff = start - new Date();
  if (diff < 2 * 60 * 60 * 1000) return "high";
  if (diff < 6 * 60 * 60 * 1000) return "medium";
  return "low";
}

function computeProgress(start) {
  const now = Date.now();
  const total = start - now + 12 * 60 * 60 * 1000;
  const elapsed = 12 * 60 * 60 * 1000 - (start - now);
  return Math.min(Math.max(elapsed / total, 0), 1);
}

const M3_EXPRESSIVE_PALETTE = {
  blue: {
    accent: "#88b7f0",
    ambientGradient: "radial-gradient(ellipse at 80% 30%, #0e346e8c 0%, #09090b 75%)",
    light: { bg: "#D7E3FF", text: "#001B3F", container: "#EEF2FF", onContainer: "#004785", badgeBg: "#BACDF8" },
    dark: { bg: "#d3e7ff", text: "#203362", container: "#e2f0ff", onContainer: "#457ed8", badgeBg: "#003F7D" },
  },
  amber: {
    accent: "#f5d397",
    ambientGradient: "radial-gradient(ellipse at 80% 30%, rgba(110, 75, 0, 0.55) 0%, #09090b 75%)",
    light: { bg: "#FFDEA5", text: "#271900", container: "#FFF2D9", onContainer: "#765B00", badgeBg: "#F0CA85" },
    dark: { bg: "#ffefbe", text: "#271900", container: "#fff5e2", onContainer: "#d99f17", badgeBg: "#594300" },
  },
  emerald: {
    accent: "#8cefcb",
    ambientGradient: "radial-gradient(ellipse at 80% 30%, rgba(0, 85, 42, 0.55) 0%, #09090b 75%)",
    light: { bg: "#A6F5BA", text: "#00210E", container: "#DBFCE3", onContainer: "#006D37", badgeBg: "#8CE3A3" },
    dark: { bg: "#b6ffd7", text: "#21542e", container: "#e4fff0", onContainer: "#17c14d", badgeBg: "#005228" },
  },
  orange: {
    accent: "#ffd6b4",
    ambientGradient: "radial-gradient(ellipse at 80% 30%, rgba(115, 45, 0, 0.55) 0%, #09090b 75%)",
    light: { bg: "#FFDBCA", text: "#341000", container: "#FFECE2", onContainer: "#984013", badgeBg: "#F6C1A7" },
    dark: { bg: "#ffdac5", text: "#703e26", container: "#ffeae2", onContainer: "#fb712c", badgeBg: "#772F03" },
  },
  purple: {
    accent: "#c8b6ff",
    ambientGradient: "radial-gradient(ellipse at 80% 30%, rgba(75, 36, 140, 0.55) 0%, #09090b 75%)",
    light: { bg: "#EBDCFF", text: "#25005A", container: "#F6EEFF", onContainer: "#6940A5", badgeBg: "#D4BFF2" },
    dark: { bg: "#e2d1ff", text: "#44236f", container: "#ecdeff", onContainer: "#a473ff", badgeBg: "#422271" },
  },
};

const Home = () => {
  const navigate = useNavigate();
  const muiTheme = useTheme();
  const isSmallScreen = useMediaQuery(muiTheme.breakpoints.down("md"));

  const [authInitialized, setAuthInitialized] = useState(() => Boolean(auth.currentUser));
  const [user, setUser] = useState(() => auth.currentUser);
  const [loading, setLoading] = useState(() => !auth.currentUser);
  const [notLoggedIn, setNotLoggedIn] = useState(false);
  const [userData, setUserData] = useState(() => {
    try {
      const uid = auth.currentUser?.uid;
      if (uid) {
        localStorage.removeItem(`bunkmate_cache_user_${uid}`);
        const raw = sessionStorage.getItem(`bunkmate_cache_user_${uid}`);
        if (raw) return JSON.parse(raw);
      }
    } catch (e) {}
    return {};
  });
  const [, setUserType] = useState("");
  const { weather, setWeather, weatherLoading, setWeatherLoading } = useWeather();
  const [aqiData, setAqiData] = useState(null);
  const [, setAqiLoading] = useState(true);
  const [, setBudgets] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [, setRemindersLoading] = useState(true);

  // Search & Filter state for the search component
  const [moreToolsOpen, setMoreToolsOpen] = useState(false);
  const [v3DrawerOpen, setV3DrawerOpen] = useState(false);

  const [myTrips, setMyTrips] = useState([]);
  const [tripMembersMap, setTripMembersMap] = useState({});
  const [, setTimelineStatsMap] = useState({});
  const [tripGroupsMap, setTripGroupsMap] = useState({});
  const [, setSliderIndex] = useState(0);
  const { mode, accent } = useThemeToggle();
  const theme = getTheme(mode, accent);
  useBackground();

  const [, setUnreadCount] = useState(0);

  const [liveAlerts, setLiveAlerts] = useState({ upcoming: [], ongoing: [], reminders: [] });
  
  const watchIdRef = useRef(null);
  
  const [, setScrolled] = useState(false);
  const [, setShowAppBar] = useState(true);

  const allFlattenedPlaces = useMemo(() => {
    if (!placesData || !placesData.states) return [];
    const allStates = Array.isArray(placesData.states) ? placesData.states : [];
    
    return allStates.flatMap(state => 
      (state.districts || []).flatMap(district => 
        (district.places || []).map(p => ({ 
          id: p.name.replace(/\s/g, '_') + '_' + state.code + '_' + district.name,
          location: `${district.name}, ${state.name}`, 
          city: district.name,
          state: state.name,
          ...p 
        }))
      )
    ).sort(() => 0.5 - Math.random());
  }, []);

  const onPlanTrip = (p) => {
    const today = new Date();
    const plus2 = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000);

    const prefill = {
      name: p.name || "",
      from: userData?.city || "My Location",
      to: `${p.city || ""}, ${p.state || ""}`.trim(),
      location:
        p.location ||
        `${userData?.city || "My Location"} → ${p.city || p.name || ""}`,
      startDate: today.toISOString().slice(0, 10),
      endDate: plus2.toISOString().slice(0, 10),
    };

    navigate("/trips/create", { state: { prefill } });
  };

  const handleToggleReminderComplete = async (reminderId, current) => {
    setReminders((prev) =>
      prev.map((r) =>
        r.id === reminderId ? { ...r, completed: !current } : r
      )
    );

    try {
      await updateDoc(doc(db, "reminders", reminderId), {
        completed: !current,
        completedAt: !current ? new Date() : null,
      });
    } catch (err) {
      console.error("Failed to toggle reminder:", err);
      setReminders((prev) =>
        prev.map((r) =>
          r.id === reminderId ? { ...r, completed: current } : r
        )
      );
    }
  };


  useEffect(() => {
    let lastScrollYVal = window.scrollY;
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScroll = window.scrollY;
          const shouldBeScrolled = currentScroll > 10;
          setScrolled((prev) => (prev !== shouldBeScrolled ? shouldBeScrolled : prev));

          const isScrollingDown = currentScroll > lastScrollYVal && currentScroll > 100;
          setShowAppBar(!isScrollingDown);

          lastScrollYVal = currentScroll;
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthInitialized(true);
      if (!firebaseUser) {
        setUser(null);
        setNotLoggedIn(true);
        setLoading(false);
        return;
      }
      setUser(firebaseUser);

      const userDocRef = doc(db, "users", firebaseUser.uid);
      const unsubscribeUser = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = convertTimestamps(docSnap.data());
          setUserData(data);
          try {
            localStorage.removeItem(`bunkmate_cache_user_${firebaseUser.uid}`);
            sessionStorage.setItem(`bunkmate_cache_user_${firebaseUser.uid}`, JSON.stringify(data));
          } catch (e) {}
          setUserType(data.type || "");
        }
        setNotLoggedIn(false);
        setLoading(false);
      }, () => {
        setUserData({});
        setUserType("");
        setLoading(false);
      });

      if (Notification.permission === "granted") {
        registerPushSubscription(firebaseUser.uid);
      } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then(permission => {
          if (permission === "granted") {
            registerPushSubscription(firebaseUser.uid);
          }
        });
      }

      return () => {
        unsubscribeUser();
      };
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [settings] = useState(() => {
    const saved = localStorage.getItem('settings');
    return saved ? JSON.parse(saved) : { locationMode: 'auto', manualLocation: '' };
  });

  useEffect(() => {
    const now = new Date();
    const in12h = 12 * 60 * 60 * 1000;
    const upcoming = [];
    const ongoing = [];
    const rems = [];

    (myTrips || []).forEach((trip) => {
      try {
        const startRaw = trip.startDate || trip.date;
        const endRaw = trip.endDate || trip.date;
        if (!startRaw) return;

        const start = new Date(startRaw);
        const end = endRaw ? new Date(endRaw) : new Date(startRaw);
        if (isNaN(start.getTime())) return;

        const from = trip.from || trip.startLocation || "Unknown";
        const to = trip.to || trip.endLocation || trip.location || "Unknown";

        if (start > now && start - now <= in12h) {
          upcoming.push({
            id: trip.id,
            name: trip.name || "Unnamed Trip",
            start,
            from,
            to,
          });
        } else if (start <= now && now <= end) {
          ongoing.push({
            id: trip.id,
            name: trip.name || "Unnamed Trip",
            start,
            end,
            from,
            to,
          });
        }
      } catch (e) {
        console.warn("Malformed trip data", e);
      }
    });

    (reminders || []).forEach((r) => {
      if (r.completed) return;
      let dt = null;
      if (r.time && typeof r.time === "string") dt = new Date(r.time);
      if (!dt && r.due) dt = new Date(r.due);
      if (!dt && r.when) dt = new Date(r.when);
      if (!dt && r.timestamp) dt = r.timestamp instanceof Date ? r.timestamp : new Date(r.timestamp);
      if (!dt) return;
      if (isNaN(dt.getTime())) return;
      if (dt > now && dt - now <= in12h) {
        rems.push({ id: r.id, text: r.text || r.title || "Reminder", time: dt });
      }
    });

    setLiveAlerts({
      upcoming: upcoming.map(t => ({
        ...t,
        priority: inferPriority(t.start),
        progress: computeProgress(t.start),
      })),
      ongoing,
      reminders: rems,
    });

  }, [myTrips, reminders]);

  const fetchWeather = async (location) => {
    try {
      let url = '';
      if (location.mode === "auto") {
        url = `https://api.openweathermap.org/data/2.5/weather?lat=${location.lat}&lon=${location.lon}&appid=${WEATHER_API_KEY}&units=metric`;
      } else if (location.mode === "manual") {
        url = `https://api.openweathermap.org/data/2.5/weather?q=${location.manualLocation}&appid=${WEATHER_API_KEY}&units=metric`;
      }
      const res = await fetch(url);
      const data = await res.json();
      if (data.cod !== 200) throw new Error("Location not found");
      const weatherObj = {
        main: data.weather?.[0]?.main || "Default",
        desc: data.weather?.[0]?.description || "",
        temp: Math.round(data.main?.temp),
        city: data.name,
        feelsLike: Math.round(data.main?.feels_like),
        humidity: data.main?.humidity,
        wind: Math.round(data.wind?.speed * 3.6),
        pressure: data.main?.pressure,
        visibility: data.visibility,
        clouds: data.clouds?.all,
        rain: data.rain?.['1h'] || 0,
        snow: data.snow?.['1h'] || 0,
        windSpeed: data.wind.speed,
        windDeg: data.wind.deg,
        windGust: data.wind.gust || 0,
        country: data.sys.country,
        sunrise: data.sys.sunrise,
        sunset: data.sys.sunset,
        timezone: data.timezone,
        id: data.id
      };
      setWeather(weatherObj);
      setWeatherLoading(false);
      localStorage.setItem(WEATHER_STORAGE_KEY, JSON.stringify(weatherObj));
      document.cookie = `${WEATHER_STORAGE_KEY}=${encodeURIComponent(
        JSON.stringify(weatherObj)
      )}; path=/; max-age=1800`;

      if (data.coord && typeof data.coord.lat === "number" && typeof data.coord.lon === "number") {
        fetchAQI(data.coord.lat, data.coord.lon, data.name, data.sys?.country);
      }
    } catch (error) {
      console.error("Weather fetch error:", error);
      setWeather(null);
      setWeatherLoading(false);
    }
  };

  const fetchAQI = async (lat, lon, cityName = "Local Area", countryName = "Live") => {
    setAqiLoading(true);
    try {
      const aqiRes = await fetch(
        `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}`
      );
      if (aqiRes.ok) {
        const json = await aqiRes.json();
        const first = json?.list?.[0];
        if (first) {
          const comp = first.components || {};
          const openWeatherAqiIndex = first.main?.aqi || 2;
          const pm25 = comp.pm2_5 || 20;
          let computedAqi = Math.round(pm25 * 2.5);
          if (openWeatherAqiIndex === 1) computedAqi = Math.min(computedAqi, 50);
          else if (openWeatherAqiIndex === 2) computedAqi = Math.max(51, Math.min(computedAqi, 100));
          else if (openWeatherAqiIndex === 3) computedAqi = Math.max(101, Math.min(computedAqi, 150));
          else if (openWeatherAqiIndex === 4) computedAqi = Math.max(151, Math.min(computedAqi, 200));
          else if (openWeatherAqiIndex === 5) computedAqi = Math.max(201, computedAqi);

          const aqiObj = {
            id: `owm_${lat}_${lon}`,
            city: cityName,
            state: countryName,
            station: "Local Ambient Monitoring",
            lat,
            lng: lon,
            last_update: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            maxAqi: computedAqi,
            pollutants: {
              "PM2.5": { value: (comp.pm2_5 || 0).toFixed(1), unit: "µg/m³" },
              "PM10": { value: (comp.pm10 || 0).toFixed(1), unit: "µg/m³" },
              "NO2": { value: (comp.no2 || 0).toFixed(1), unit: "µg/m³" },
              "O3": { value: (comp.o3 || 0).toFixed(1), unit: "µg/m³" },
              "SO2": { value: (comp.so2 || 0).toFixed(1), unit: "µg/m³" },
              "CO": { value: (comp.co || 0).toFixed(1), unit: "µg/m³" },
            },
          };
          setAqiData(aqiObj);
          setAqiLoading(false);
          return;
        }
      }
    } catch (err) {
      console.warn("OpenWeather AQI fetch error, trying CPCB fallback:", err);
    }

    try {
      const response = await fetch(CPCB_URL);
      const json = await response.json();
      const stationsMap = {};
      json.records.forEach((r) => {
        const key = r.station;
        if (!stationsMap[key]) {
          stationsMap[key] = {
            id: r.id || key,
            city: r.city,
            station: r.station,
            state: r.state,
            lat: parseFloat(r.latitude),
            lng: parseFloat(r.longitude),
            last_update: r.last_update,
            pollutants: {},
            maxAqi: 0,
          };
        }
        const val = parseInt(r.avg_value) || 0;
        stationsMap[key].pollutants[r.pollutant_id] = { value: r.avg_value, unit: r.pollutant_unit };
        if (val > stationsMap[key].maxAqi) stationsMap[key].maxAqi = val;
      });
      const grouped = Object.values(stationsMap).filter((s) => !isNaN(s.lat));
      let minDist = Infinity;
      let nearest = null;
      grouped.forEach((s) => {
        const dist = Math.sqrt((lat - s.lat) ** 2 + (lon - s.lng) ** 2);
        if (dist < minDist) {
          minDist = dist;
          nearest = s;
        }
      });
      setAqiData(nearest);
      setAqiLoading(false);
    } catch (error) {
      console.error("AQI fetch fallback error:", error);
      setAqiLoading(false);
    }
  };

  useEffect(() => {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    if (settings.locationMode === "auto") {
      if (navigator.geolocation) {
        watchIdRef.current = navigator.geolocation.watchPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            const location = {
              mode: "auto",
              lat: latitude,
              lon: longitude,
            };
            fetchWeather(location);
          },
          (error) => {
            console.error('Geolocation error:', error);
            setWeatherLoading(false);
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
        );
      } else {
        console.error('Geolocation not supported');
        setWeatherLoading(false);
      }
    } else if (settings.locationMode === "manual") {
      const manualLocation = localStorage.getItem("manualLocation") || settings.manualLocation;
      if (manualLocation) {
        const location = {
          mode: "manual",
          manualLocation,
        };
        fetchWeather(location);
      } else {
        setWeatherLoading(false);
      }
      setAqiData(null);
      setAqiLoading(false);
    }

    return () => {
      if (watchIdRef.current) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.locationMode, settings.manualLocation]);

  useEffect(() => {
    if (settings.locationMode === "auto") {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            fetchAQI(position.coords.latitude, position.coords.longitude);
          },
          (error) => {
            console.error('AQI geolocation error:', error);
            setAqiLoading(false);
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
        );
      } else {
        setAqiLoading(false);
      }
    } else {
      setAqiData(null);
      setAqiLoading(false);
    }
  }, [settings.locationMode]);

  useEffect(() => {
    if (!user?.uid) {
      setReminders([]);
      setRemindersLoading(false);
      return;
    }

    setRemindersLoading(true);
    
    const unsubscribe = onSnapshot(
      query(collection(db, "reminders"), where("uid", "==", user.uid)),
      (snapshot) => {
        const remindersData = snapshot.docs.map((doc) => {
          const data = convertTimestamps(doc.data()) || {};
          let dateStr = "";
          if (data.date instanceof Date) {
            dateStr = !isNaN(data.date.getTime()) ? data.date.toLocaleDateString() : "";
          } else if (typeof data.date === "string") {
            dateStr = data.date;
          }
          let timeStr = "";
          if (data.time instanceof Date) {
            timeStr = !isNaN(data.time.getTime()) ? data.time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
          } else if (typeof data.time === "string") {
            timeStr = data.time;
          }
          return { 
            id: doc.id, 
            ...data,
            date: dateStr,
            time: timeStr,
          };
        });
        setReminders(remindersData);
        setRemindersLoading(false);
      },
      (error) => {
        console.error("Error fetching reminders:", error);
        setRemindersLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user?.uid) {
      setBudgets([]);
      setLoading(false);
      return;
    }
    setLoading(true);

    const budgetsDocRef = doc(db, "budgets", user.uid);

    const unsubscribeBudgets = onSnapshot(budgetsDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = convertTimestamps(docSnap.data());
        setBudgets(data.items || []);
      } else {
        setBudgets([]);
      }
      setLoading(false);
    }, () => {
      setBudgets([]);
      setLoading(false);
    });

    return () => unsubscribeBudgets();
  }, [user]);

  useEffect(() => {
    if (!auth.currentUser) return;

    const userId = auth.currentUser.uid;
    const notificationsQuery = query(
        collection(db, "notifications"),
        where("uid", "==", userId),
        where("seen", "==", false)
    );

    const unsubscribe = onSnapshot(notificationsQuery, (querySnapshot) => {
        setUnreadCount(querySnapshot.size);
    });

    return () => unsubscribe();
  }, []);

  const textColor = useMemo(
    () => (mode === "dark" ? "#fff" : "#000"),
    [mode]
  );

  const homeMemberCache = useRef(new Map());
  const homeGroupCache = useRef(new Map());
  const timelineUnsubsRef = useRef([]);

  useEffect(() => {
    if (!user?.uid) {
      setMyTrips([]);
      setTripMembersMap({});
      setTimelineStatsMap({});
      setTripGroupsMap({});
      timelineUnsubsRef.current.forEach(u => u && u());
      timelineUnsubsRef.current = [];
      return;
    }

    const tripsQuery = query(
      collection(db, "trips"),
      where("members", "array-contains", user.uid)
    );

    const unsubscribeTrips = onSnapshot(tripsQuery, (querySnapshot) => {
      const tripsList = [];
      querySnapshot.forEach(doc => tripsList.push({ id: doc.id, ...convertTimestamps(doc.data()) }));
      setMyTrips(tripsList);

      timelineUnsubsRef.current.forEach(unsub => unsub && unsub());
      timelineUnsubsRef.current = tripsList.map(trip => {
        const timelineCol = collection(db, "trips", trip.id, "timeline");
        return onSnapshot(timelineCol, snap => {
          const events = snap.docs.map(d => convertTimestamps(d.data()));
          const total = events.length || 1;
          const completed = events.filter(e => e.completed === true).length;
          setTimelineStatsMap(prev => ({
            ...prev,
            [trip.id]: { completed, total, percent: Math.round((completed / total) * 100) }
          }));
        });
      });

      tripsList.forEach(async (trip) => {
        if (trip.members && Array.isArray(trip.members)) {
          const membersData = await Promise.all(
            trip.members.map(async uid => {
              if (homeMemberCache.current.has(uid)) return homeMemberCache.current.get(uid);
              try {
                const d = await getDoc(doc(db, "users", uid));
                if (d.exists()) {
                  const m = { uid: d.id, ...convertTimestamps(d.data()) };
                  homeMemberCache.current.set(uid, m);
                  return m;
                }
              } catch (e) {
                console.warn("Home member fetch error:", e);
              }
              return null;
            })
          );
          setTripMembersMap(prev => ({ ...prev, [trip.id]: membersData.filter(Boolean) }));
        }
      });
    });

    return () => {
      unsubscribeTrips();
      timelineUnsubsRef.current.forEach(u => u && u());
      timelineUnsubsRef.current = [];
    };
  }, [user]);

  useEffect(() => {
    if (myTrips && myTrips.length > 0) {
      setSliderIndex(getDefaultTripIndex(myTrips));
    }
  }, [myTrips]);

  useEffect(() => {
    if (!myTrips.length) {
      setTripGroupsMap({});
      return;
    }

    const fetchGroupsForTrips = async () => {
      const groupMap = {};
      await Promise.all(
        myTrips.map(async (trip) => {
          if (homeGroupCache.current.has(trip.id)) {
            groupMap[trip.id] = homeGroupCache.current.get(trip.id);
            return;
          }
          let gData = null;
          try {
            const groupSnap = await getDoc(doc(db, "groupChats", trip.id));
            if (groupSnap.exists()) {
              gData = convertTimestamps(groupSnap.data());
            }
            if (!gData?.iconURL) {
              const gq = query(collection(db, "groupChats"), where("tripId", "==", trip.id));
              const gqSnap = await getDocs(gq);
              if (!gqSnap.empty) {
                gData = convertTimestamps(gqSnap.docs[0].data());
              }
            }
          } catch (e) {
            console.warn("Home group fetch error:", e);
          }
          if (gData) {
            homeGroupCache.current.set(trip.id, gData);
            groupMap[trip.id] = gData;
          }
        })
      );
      setTripGroupsMap(groupMap);
    };

    fetchGroupsForTrips();
  }, [myTrips]);

  async function registerPushSubscription(uid) {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const vapidRes = await fetch(VAPID_PUBLIC_KEY_URL);
        const { publicKey } = await vapidRes.json();
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }
      await fetch(`${SAVE_SUBSCRIPTION_URL}?uid=${uid}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub),
      });
    } catch (e) {
      // Ignore
    }
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready.then(reg => {
      reg.addEventListener("message", event => {
        if (event.data && event.data.type === "push-notification") {
          const { title, body } = event.data;
          if (Notification.permission === "granted") {
            new Notification(title, { body });
          }
        }
      });
    });
  }, []);

  if (!authInitialized) {
    return <HomeSkullLoader />;
  }

  if (notLoggedIn) {
    navigate("/login", { replace: true });
    return null;
  }

  // ─── HELPER RENDERERS FOR MOBILE AND DESKTOP LAYOUTS ───
  const renderGreetings = (isMobile = false) => (
    <Box
      sx={{
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        mb: 1.5,
        px: isMobile ? 0 : 0.5,
        userSelect: "none",
      }}
    >
      <Box>
        <Typography
          variant="h5"
          sx={{
            fontSize: { xs: "0.95rem", sm: "1.1rem", md: "1.2rem" },
            letterSpacing: 0.3,
            color: textColor + "ac",
            display: "flex",
            alignItems: "center",
            gap: 1,
            lineHeight: 1.2,
            animation: "fadeSlideIn 0.7s ease",
          }}
        >
          {getGreeting()},
        </Typography>
        <Typography
          variant="inherit"
          sx={{
            fontSize: { xs: "1.25rem", sm: "1.45rem", md: "1.65rem" },
            fontWeight: "bold",
            lineHeight: 1.2,
            color: textColor,
            letterSpacing: "-0.01em",
          }}
        >
          {userData.name || "Explorer"}
        </Typography>
      </Box>

      <Box
        sx={{
          transition: "transform 0.3s ease",
          backgroundColor: mode === "dark" ? "#f1f1f108" : "#0c0c0c08",
          backdropFilter: "blur(120px)",
          WebkitBackdropFilter: "blur(120px)",
          color: textColor,
          borderRadius: "50%",
          boxShadow:
            mode === "dark"
              ? `
                inset 0 1px 1px rgba(255, 255, 255, 0.11),
                inset 0 -1px 1px rgba(255, 255, 255, 0.07),
                0 1px 0px rgba(0,0,0,0.1)
              `
              : `
                inset 0 1px 1px rgba(255,255,255,0.8),
                inset 0 -1px 1px rgba(0,0,0,0.1),
                0 1px 0px rgba(0,0,0,0.1)
              `,
          p: 1.2,
          border: mode === "dark" ? "1px solid #ffffff15" : "1px solid #00000008",
          "&:hover": { transform: "scale(1.05)" },
        }}
      >
        <Notifications sx={{ color: textColor }} />
      </Box>
    </Box>
  );

  const renderWeatherAndAQI = (isMobile = false) => (
    <Box
      sx={{
        display: "flex",
        alignItems: "flex-start",
        flexDirection: "row",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 1.5,
        borderRadius: 3,
        pt: 0.5,
        pb: 1,
        px: { xs: 0, sm: 1 },
        animation: `${fadeIn} 0.7s`,
        zIndex: 3,
        position: "relative",
      }}
    >
      <WeatherWidget
        weather={weather}
        weatherLoading={weatherLoading}
        mode={mode}
        textColor={textColor}
        theme={theme}
      />

      <AQIWidget
        aqiData={aqiData}
        mode={mode}
      />
    </Box>
  );

  const renderTripAlerts = (isMobile = false) => (
    <Card
      sx={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        alignItems: "center",
        p: 0,
        mt: isMobile ? 2 : 1,
        borderRadius: 8,
        backgroundImage: "none",
        backgroundColor: 'transparent',
        color: mode === "dark" ? "#f5f5f5" : "#111",
        boxShadow: mode === "dark" ? 'inset 0 1px 3px rgba(255, 255, 255, 0.08), inset 0 -1px 3px rgba(255, 255, 255, 0.02), 0 0px 0px rgba(0,0,0,0.1)' : 'inset 0 1px 8px rgba(0, 0, 0, 0.04), inset 0 -1px 8px rgba(0, 0, 0, 0.03), 0 0px 0px rgba(0,0,0,0.1)',
        border: 'none',
        width: "100%",
        minWidth: 260,
        maxWidth: isMobile ? 480 : "100%",
        gap: 1,
      }}
    >
      <OngoingTripsAlerts
        ongoingAlerts={liveAlerts.ongoing}
        tripGroupsMap={tripGroupsMap}
        mode={mode}
        navigate={navigate}
      />

      <UpcomingTripsAlerts
        upcomingAlerts={liveAlerts.upcoming}
        mode={mode}
        isSmallScreen={isSmallScreen}
      />
    </Card>
  );

  const renderQuickTools = (isMobile = false) => {
    const allTools = [
      {
        title: "Create Trip",
        icon: <CompassIcon />,
        color: "blue",
        onClick: () => navigate("/trips/create"),
      },
      {
        title: "Notes",
        icon: <NoteAltOutlinedIcon />,
        color: "purple",
        onClick: () => navigate("/notes"),
      },
      {
        title: "Explore",
        icon: <GpsFixedOutlinedIcon />,
        color: "emerald",
        onClick: () => navigate("/explore"),
      },
      {
        title: "Expenses",
        icon: <ReceiptIcon />,
        color: "emerald",
        onClick: () => navigate("/expenses"),
      },
      {
        title: "To-do list",
        icon: <CheckCircleOutlineIcon />,
        color: "amber",
        onClick: () => navigate("/todos"),
      },
      {
        title: "Invite friends",
        icon: <PersonAddAltOutlinedIcon />,
        color: "orange",
        onClick: () => navigate("/friends"),
      },
    ];

    if (isMobile) {
      // Mobile: 4x1 row grid with first 3 buttons + More button to open options drawer
      const topThree = allTools.slice(0, 3);
      const morePalette = M3_EXPRESSIVE_PALETTE.purple;

      return (
        <Box sx={{ my: 2, mb: 0, px: 1.5 }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: 1,
              minWidth: 0,
            }}
          >
            {topThree.map((action) => {
              const palette = M3_EXPRESSIVE_PALETTE[action.color];
              const colors = mode === "dark" ? palette.dark : palette.light;

              return (
                <Box
                  key={action.title}
                  component="div"
                  role="button"
                  tabIndex={0}
                  onClick={action.onClick}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      action.onClick();
                    }
                  }}
                  sx={{
                    minWidth: 0,
                    minHeight: 82,
                    p: 0.8,
                    boxSizing: "border-box",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 0.8,
                    borderRadius: 5,
                    cursor: "pointer",
                    userSelect: "none",
                    WebkitTapHighlightColor: "transparent",
                    bgcolor: mode === "dark" ? "#f1f1f104" : `${palette.accent}10`,
                    boxShadow: mode === "dark"
                      ? "inset 0 1px 1px rgba(255, 255, 255, 0.08)"
                      : "inset 0 1px 4px rgba(0, 0, 0, 0.04)",
                    transition: "all 150ms ease",
                    "&:hover": {
                      bgcolor: mode === "dark" ? "rgba(255,255,255,0.055)" : "rgba(0,0,0,0.035)",
                      transform: "translateY(-2px)",
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 7,
                      bgcolor: mode === "dark" ? `${palette.accent}20` : `${palette.accent}80`,
                      color: mode === "dark" ? palette.accent : colors.onContainer,
                      "& .MuiSvgIcon-root": { fontSize: 22 },
                    }}
                  >
                    {action.icon}
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{
                      width: "100%",
                      minWidth: 0,
                      textAlign: "center",
                      fontSize: "0.7rem",
                      lineHeight: 1.2,
                      fontWeight: 600,
                      color: textColor,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {action.title}
                  </Typography>
                </Box>
              );
            })}

            {/* 4th: More button to open quick action options drawer */}
            <Box
              component="div"
              role="button"
              tabIndex={0}
              onClick={() => setMoreToolsOpen(true)}
              sx={{
                minWidth: 0,
                minHeight: 82,
                p: 0.8,
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 0.8,
                borderRadius: 5,
                cursor: "pointer",
                userSelect: "none",
                WebkitTapHighlightColor: "transparent",
                bgcolor: mode === "dark" ? "#f1f1f104" : `${morePalette.accent}10`,
                boxShadow: mode === "dark"
                  ? "inset 0 1px 1px rgba(255, 255, 255, 0.08)"
                  : "inset 0 1px 4px rgba(0, 0, 0, 0.04)",
                transition: "all 150ms ease",
                "&:hover": {
                  bgcolor: mode === "dark" ? "rgba(255,255,255,0.055)" : "rgba(0,0,0,0.035)",
                  transform: "translateY(-2px)",
                },
              }}
            >
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 7,
                  bgcolor: mode === "dark" ? `${morePalette.accent}20` : `${morePalette.accent}80`,
                  color: mode === "dark" ? morePalette.accent : morePalette.light.onContainer,
                  "& .MuiSvgIcon-root": { fontSize: 22 },
                }}
              >
                <MoreHorizOutlinedIcon />
              </Box>
              <Typography
                variant="caption"
                sx={{
                  width: "100%",
                  minWidth: 0,
                  textAlign: "center",
                  fontSize: "0.7rem",
                  lineHeight: 1.2,
                  fontWeight: 600,
                  color: textColor,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                More
              </Typography>
            </Box>
          </Box>

          {/* Quick Actions Options Drawer */}
          <SwipeableDrawer
            anchor="bottom"
            open={moreToolsOpen}
            onClose={() => setMoreToolsOpen(false)}
            onOpen={() => setMoreToolsOpen(true)}
            ModalProps={{ BackdropProps: { sx: drawerBackdropSx } }}
            PaperProps={{
              sx: {
                ...drawerPaperSx(mode),
                p: 3,
                pb: 6,
                borderRadius: "24px 24px 0 0",
              },
            }}
          >
            <DrawerHandle mode={mode} />
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
              <Typography variant="h6" fontWeight={800}>
                Quick Tools
              </Typography>
              <IconButton size="small" onClick={() => setMoreToolsOpen(false)}>
                <CloseOutlinedIcon fontSize="small" />
              </IconButton>
            </Box>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 2,
              }}
            >
              {allTools.map((tool) => {
                const palette = M3_EXPRESSIVE_PALETTE[tool.color];
                const colors = mode === "dark" ? palette.dark : palette.light;
                return (
                  <Box
                    key={tool.title}
                    onClick={() => {
                      setMoreToolsOpen(false);
                      tool.onClick();
                    }}
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 1,
                      p: 1.5,
                      borderRadius: 4,
                      cursor: "pointer",
                      bgcolor: mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                      transition: "all 0.15s ease",
                      "&:hover": {
                        bgcolor: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                      },
                    }}
                  >
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 3,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        bgcolor: mode === "dark" ? `${palette.accent}20` : `${palette.accent}80`,
                        color: mode === "dark" ? palette.accent : colors.onContainer,
                      }}
                    >
                      {tool.icon}
                    </Box>
                    <Typography variant="body2" sx={{ fontWeight: 600, textAlign: "center", fontSize: "0.8rem" }}>
                      {tool.title}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </SwipeableDrawer>
        </Box>
      );
    }

    // Desktop: Responsive 3x2 Grid displaying ALL Quick Actions directly
    return (
      <Box sx={{ my: 1, mb: 0, px: 0.5 }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 1.5,
            minWidth: 0,
          }}
        >
          {allTools.map((action) => {
            const palette = M3_EXPRESSIVE_PALETTE[action.color];
            const colors = mode === "dark" ? palette.dark : palette.light;

            return (
              <Box
                key={action.title}
                component="div"
                role="button"
                tabIndex={0}
                onClick={action.onClick}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    action.onClick();
                  }
                }}
                sx={{
                  minWidth: 0,
                  minHeight: 92,
                  p: 1.2,
                  boxSizing: "border-box",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 0.8,
                  borderRadius: 5,
                  cursor: "pointer",
                  userSelect: "none",
                  WebkitTapHighlightColor: "transparent",
                  bgcolor: mode === "dark" ? "#f1f1f104" : `${palette.accent}10`,
                  border: "0px solid transparent",
                  boxShadow:
                    mode === "dark"
                      ? "inset 0 1px 1px rgba(255, 255, 255, 0.08)"
                      : "inset 0 1px 4px rgba(0, 0, 0, 0.04)",
                  transition: "background-color 150ms ease, transform 150ms ease",
                  "&:hover": {
                    bgcolor: mode === "dark" ? "rgba(255,255,255,0.055)" : "rgba(0,0,0,0.035)",
                    transform: "translateY(-2px)",
                  },
                }}
              >
                <Box
                  sx={{
                    width: 46,
                    height: 46,
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 7,
                    bgcolor: mode === "dark" ? `${palette.accent}20` : `${palette.accent}80`,
                    color: mode === "dark" ? palette.accent : colors.onContainer,
                    "& .MuiSvgIcon-root": { fontSize: 23 },
                  }}
                >
                  {action.icon}
                </Box>
                <Typography
                  variant="caption"
                  sx={{
                    width: "100%",
                    minWidth: 0,
                    textAlign: "center",
                    fontSize: "0.75rem",
                    lineHeight: 1.2,
                    fontWeight: 600,
                    color: textColor,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {action.title}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Box>
    );
  };

    const renderReminders = (isMobile = false) => (
    <Box sx={{ width: "100%", mt: isMobile ? 0 : 1, px: isMobile ? 1.5 : 0.5 }}>
      <RemindersGlimpse
        reminders={reminders}
        mode={mode}
        handleToggleReminderComplete={handleToggleReminderComplete}
      />
    </Box>
  );

  const renderExploreDashboard = () => (
    <Box sx={{ width: "100%" }}>
      <ExploreAndTripsDashboard
        initialTrips={myTrips}
        initialPlaces={allFlattenedPlaces}
        userData={userData}
        onPlanTrip={onPlanTrip}
        mode={mode}
        navigate={navigate}
        tripGroupsMap={tripGroupsMap}
        tripMembersMap={tripMembersMap}
      />
    </Box>
  );

  const renderSavedPlaces = (isMobile = false) => (
    <Box sx={{ width: "100%", mt: 0, px: isMobile ? 1.5 : 0 }}>
      <SavedTripsView 
        userId={user?.uid} 
        userData={userData} 
        mode={mode} 
        layout="carousel"
        onPlanTrip={onPlanTrip}
        navigate={navigate}
        tripGroupsMap={tripGroupsMap}
        tripMembersMap={tripMembersMap}
      />
    </Box>
  );

  return (
    <ThemeProvider theme={theme}>
      <BetaAccessGuard>
        <Box
          sx={{
            display: "flex",
            minHeight: "100vh",
            flexDirection: { xs: 'column', lg: 'row' },
            backgroundColor: mode === "dark" ? "#0c0c0c" : "#f1f1f1",
            color: mode === "dark" ? "#fff" : "#000",
          }}
        >
          <Box sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}>
            {isSmallScreen && (
              <Box
                sx={{
                  zIndex: 1,
                  mb: 1,
                  color: textColor,
                }}
              >
                <Container
                  maxWidth="lg"
                  sx={{
                    pt: { xs: 2.5, sm: 3.5 },
                    pb: 2,
                    position: "relative",
                    zIndex: 3,
                    background: mode === "dark" 
                      ? 'linear-gradient(to top, #00000000 0%, #003c6e50 50%, #00345e84 100%)'
                      : 'linear-gradient(to top, #00000000 0%, #5eb7ff84 50%, #5eb7ff84 100%)',
                  }}
                >
                  {renderGreetings(true)}
                  {renderWeatherAndAQI(true)}
                  {renderTripAlerts(true)}
                  {renderQuickTools(true)}
                </Container>
              </Box>
            )}

            <Box>
              {isSmallScreen ? (
                // ─── MOBILE LOWER SECTION (Update Showcase, Search, Your Trips, Saved Trips, Explore Places, Reminders) ───
                <Container
                  maxWidth="lg"
                  sx={{
                    position: "relative",
                    zIndex: 3,
                    display: "flex",
                    flexDirection: "column",
                    gap: 3.5,
                    animation: `${fadeIn} 0.8s ease both`,
                    px: { xs: 2, md: 4 },
                    my: 1,
                  }}
                >
                  {/* 0. BunkMates v3 Update Drawer Trigger (Pre-8PM closable drawer trigger; Fullscreen after 8PM) */}
                  {!v3DrawerOpen && (
                    <V3UpdateReopenPill
                      mode={mode}
                      onOpen={() => setV3DrawerOpen(true)}
                    />
                  )}

                  {/* 1. Search button instead of airbnb styled search */}
                  <RotatingSearchButton navigate={navigate} isDark={mode === "dark"} />

                  {/* 2. Your Trips Section (X-Axis Horizontal Scroll) */}
                  <YourTripsHorizontalScroll
                    myTrips={myTrips}
                    tripGroupsMap={tripGroupsMap}
                    tripMembersMap={tripMembersMap}
                    mode={mode}
                    navigate={navigate}
                  />

                  {/* 3. Explore Places Section (X-Axis Horizontal Scroll) */}
                  <FeaturedPlaces
                    allFlattenedPlaces={allFlattenedPlaces}
                    userData={userData}
                    onPlanTrip={onPlanTrip}
                    mode={mode}
                    navigate={navigate}
                  />

                  {/* 4. Saved Trips / Places Section (X-Axis Horizontal Scroll) */}
                  <Box sx={{ width: "100%" }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1, px: 0.5 }}>
                      <Typography variant="h6" sx={{ fontWeight: 800, fontSize: "1.15rem" }}>
                        Saved Places & Trips
                      </Typography>
                    </Box>
                    <SavedTripsView 
                      userId={user?.uid} 
                      userData={userData} 
                      mode={mode} 
                      layout="carousel"
                      onPlanTrip={onPlanTrip}
                      navigate={navigate}
                      tripGroupsMap={tripGroupsMap}
                      tripMembersMap={tripMembersMap}
                    />
                  </Box>

                  {/* 5. Reminders Section */}
                  <Container maxWidth="lg" sx={{ mt: 0, px: 0 }}>
                    {renderReminders(true)}
                  </Container>
                </Container>
              ) : (
                // ─── DESKTOP TWO-COLUMN LAYOUT ───
                // Left: Weather, AQI, Quick Tools (All displayed), Reminders
                // Right: Search Bar, Your Trips (x-scroll), Saved Trips (x-scroll), Explore Places (3 cards, y-scroll)
                <Box
                  sx={{
                    zIndex: 1,
                    mb: 2,
                    color: textColor,
                    position: "relative",
                    background: mode === "dark"
                      ? 'linear-gradient(to bottom, #00345e50 0%, #003c6e20 200px, #00000000 450px)'
                      : 'linear-gradient(to bottom, #5eb7ff55 0%, #5eb7ff18 200px, #00000000 450px)',
                  }}
                >
                  <Container
                    maxWidth="xl"
                    sx={{
                      pt: { md: 4, lg: 5 },
                      pb: 4,
                      px: { md: 4, lg: 5 },
                      position: "relative",
                      zIndex: 3,
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        flexDirection: "row",
                        gap: { md: 3.5, lg: 4.5 },
                        alignItems: "flex-start",
                        width: "100%",
                      }}
                    >
                      {/* LEFT SECTION: Greetings, Weather & AQI, Trip Alerts, Quick Tools (All 6), Reminders */}
                      <Box
                        sx={{
                          width: { md: "380px", lg: "410px", xl: "440px" },
                          flexShrink: 0,
                          display: "flex",
                          flexDirection: "column",
                          gap: 2,
                          position: "sticky",
                          top: 24,
                          maxHeight: "calc(100vh - 48px)",
                          overflowY: "auto",
                          scrollbarWidth: "none",
                          "&::-webkit-scrollbar": { display: "none" },
                          pr: 0.5,
                        }}
                      >
                        {renderGreetings(false)}
                        {renderWeatherAndAQI(false)}
                        {renderTripAlerts(false)}
                        {renderQuickTools(false)}
                        {renderReminders(false)}
                      </Box>

                      {/* RIGHT SECTION: Airbnb Search, Your Trips (x-scroll), Saved Trips (x-scroll), Explore Places (3 cards, y-scroll) */}
                      <Box
                        sx={{
                          flex: 1,
                          minWidth: 0,
                          display: "flex",
                          flexDirection: "column",
                          gap: 3.5,
                        }}
                      >
                        {/* 0. BunkMates v3 Update Drawer Trigger (Pre-8PM closable drawer trigger; Fullscreen after 8PM) */}
                        {!v3DrawerOpen && (
                          <V3UpdateReopenPill
                            mode={mode}
                            onOpen={() => setV3DrawerOpen(true)}
                          />
                        )}

                        {/* 1. Airbnb Style Destination / Dates / Guests Search Bar */}
                        <AirbnbSearchBar mode={mode} navigate={navigate} />

                        {/* 2. Your Trips Section (X-Axis Horizontal Scroll) */}
                        <YourTripsHorizontalScroll
                          myTrips={myTrips}
                          tripGroupsMap={tripGroupsMap}
                          tripMembersMap={tripMembersMap}
                          mode={mode}
                          navigate={navigate}
                        />

                        {/* 3. Saved Trips / Places Section (X-Axis Horizontal Scroll) */}
                        <Box sx={{ width: "100%" }}>
                          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1, px: 0.5 }}>
                            <Typography variant="h6" sx={{ fontWeight: 800, fontSize: "1.15rem" }}>
                              Saved Places & Trips
                            </Typography>
                          </Box>
                          <SavedTripsView 
                            userId={user?.uid} 
                            userData={userData} 
                            mode={mode} 
                            layout="carousel"
                            onPlanTrip={onPlanTrip}
                            navigate={navigate}
                            tripGroupsMap={tripGroupsMap}
                            tripMembersMap={tripMembersMap}
                          />
                        </Box>

                        {/* 4. Explore Places Section (3 Cards Per Row & Y-Axis Infinite Scroll) */}
                        <ExplorePlacesGrid
                          allFlattenedPlaces={allFlattenedPlaces}
                          userData={userData}
                          onPlanTrip={onPlanTrip}
                          mode={mode}
                          navigate={navigate}
                        />
                      </Box>
                    </Box>
                  </Container>
                </Box>
              )}

              <Box
                sx={{
                  top: 0,
                  zIndex: 20,
                  display: "flex",
                  flexGrow: 1,
                  borderRadius: "30px 30px 0 0",
                  pt: 2,
                  background: `
                    linear-gradient(
                      to top,
                      ${mode === "dark" ? "rgba(12,12,12,0.96)" : "rgba(241,241,241,0.96)"} 40%,
                      ${mode === "dark" ? "rgba(12, 12, 12, 0.92)" : "rgba(241,241,241,0.72)"} 85%,
                      ${mode === "dark" ? "rgba(0, 0, 0, 0.06)" : "rgba(255, 255, 255, 0.08)"} 100%
                    )
                  `,
                  transition: "background 600ms cubic-bezier(.4,0,.2,1)",
                }}
              >
                <Container maxWidth="lg" sx={{ flexGrow: 1, pt: 0, position: "relative" }}>
                  <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                    <FloatingSearch mode={mode} />
                  </Box>

                  {loading ? (
                    <PlacesGridSkullLoader count={6} /> 
                  ) : (
                    <Grid container spacing={3} pt={1} justifyContent={"center"}>

                      <Box
                        sx={{
                          mt: 5,
                          mb: 16,
                          textAlign: "center",
                          userSelect: "none",
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                          opacity: 0.55,
                          transition: "opacity .25s ease",
                          "&:hover": { opacity: 0.85 },
                          width: "100%",
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{
                            fontWeight: 800,
                            letterSpacing: "0.08em",
                            fontSize: "0.72rem",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 0.6,
                            color: "text.secondary",
                            px: 2.5,
                            py: 1,
                            borderRadius: 999,
                            backdropFilter: "blur(10px)",
                            background: "rgba(0,0,0,0.04)",
                            boxShadow: "0 6px 18px rgba(0,0,0,0.08)",
                          }}
                        >
                          BunkMate v{packageJson.version || "N/A"}
                          <span style={{ opacity: 0.6 }}>—</span>
                          Made with ❤️
                        </Typography>
                      </Box>
                    </Grid>
                  )}
                </Container>
              </Box>
            </Box>
          </Box>
        </Box>

        <V3UpdateShowcase
          mode={mode}
          drawerOpen={v3DrawerOpen}
          setDrawerOpen={setV3DrawerOpen}
        />

      </BetaAccessGuard>
    </ThemeProvider>
  );
};

export default Home;
