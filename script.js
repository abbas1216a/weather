const searchForm = document.getElementById('search-form');
const cityInput = document.getElementById('city-input');
const currentTemp = document.getElementById('current-temp');
const currentDescription = document.getElementById('current-description');
const currentLocation = document.getElementById('current-location');
const currentDate = document.getElementById('current-date');
const bigIcon = document.getElementById('big-icon');
const bigLabel = document.getElementById('big-label');
const highTemp = document.getElementById('high-temp');
const lowTemp = document.getElementById('low-temp');
const windSpeed = document.getElementById('wind-speed');
const sunrise = document.getElementById('sunrise');
const sunset = document.getElementById('sunset');
const forecastGrid = document.getElementById('forecast-grid');

const weatherCodeMap = {
  0: { text: 'Clear sky', icon: '☀️' },
  1: { text: 'Mainly clear', icon: '🌤️' },
  2: { text: 'Partly cloudy', icon: '⛅' },
  3: { text: 'Overcast', icon: '☁️' },
  45: { text: 'Fog', icon: '🌫️' },
  48: { text: 'Depositing rime fog', icon: '🌫️' },
  51: { text: 'Light drizzle', icon: '🌦️' },
  53: { text: 'Moderate drizzle', icon: '🌧️' },
  55: { text: 'Dense drizzle', icon: '🌧️' },
  56: { text: 'Freezing drizzle', icon: '🌧️' },
  57: { text: 'Freezing drizzle', icon: '🌧️' },
  61: { text: 'Light rain', icon: '🌧️' },
  63: { text: 'Moderate rain', icon: '🌧️' },
  65: { text: 'Heavy rain', icon: '⛈️' },
  66: { text: 'Freezing rain', icon: '🌨️' },
  67: { text: 'Heavy freezing rain', icon: '🌨️' },
  71: { text: 'Light snow', icon: '🌨️' },
  73: { text: 'Snow', icon: '❄️' },
  75: { text: 'Heavy snow', icon: '❄️' },
  77: { text: 'Snow grains', icon: '❄️' },
  80: { text: 'Rain showers', icon: '🌦️' },
  81: { text: 'Strong rain showers', icon: '🌧️' },
  82: { text: 'Violent rain showers', icon: '⛈️' },
  95: { text: 'Thunderstorm', icon: '⛈️' },
  96: { text: 'Thunderstorm with hail', icon: '⛈️' },
  99: { text: 'Thunderstorm with hail', icon: '⛈️' }
};

searchForm.addEventListener('submit', event => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (city) {
    loadWeather(city);
  }
});

async function loadWeather(city) {
  updateLoadingState(true);
  try {
    const location = await geocodeCity(city);
    const weather = await fetchWeather(location.latitude, location.longitude, location.timezone || 'auto');
    renderWeather(weather, location);
  } catch (error) {
    showError(error.message || 'Unable to load weather.');
  } finally {
    updateLoadingState(false);
  }
}

async function geocodeCity(city) {
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`);
  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error('City not found. Please enter a valid location.');
  }
  return data.results[0];
}

async function fetchWeather(latitude, longitude, timezone = 'auto') {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&timezone=${timezone}&current_weather=true&hourly=weathercode,temperature_2m&daily=weathercode,temperature_2m_max,temperature_2m_min,sunrise,sunset&forecast_days=7`;
  const response = await fetch(url);
  const data = await response.json();
  if (data.error) {
    throw new Error(data.reason || 'Weather service error');
  }
  return data;
}

function renderWeather(weather, location) {
  const current = weather.current_weather;
  const daily = weather.daily;
  const hourly = weather.hourly;
  const cityName = `${location.name}${location.country ? ', ' + location.country : ''}`;
  const currentCode = weatherCodeMap[current.weathercode] || { text: 'Unknown', icon: '❓' };

  currentTemp.textContent = `${Math.round(current.temperature)}°C`;
  currentDescription.textContent = currentCode.text;
  currentLocation.textContent = cityName;
  currentDate.textContent = formatDate(new Date(current.time));
  bigIcon.textContent = currentCode.icon;
  bigLabel.textContent = currentCode.text;

  highTemp.textContent = `${Math.round(daily.temperature_2m_max[0])}°C`;
  lowTemp.textContent = `${Math.round(daily.temperature_2m_min[0])}°C`;
  windSpeed.textContent = `${Math.round(current.windspeed)} km/h`;
  sunrise.textContent = formatHour(daily.sunrise[0]);
  sunset.textContent = formatHour(daily.sunset[0]);

  // Render hourly forecast (next 24 hours)
  renderHourlyForecast(hourly);

  // Render daily forecast
  forecastGrid.innerHTML = daily.time
    .map((date, index) => {
      const code = daily.weathercode[index];
      const weatherInfo = weatherCodeMap[code] || { text: 'Unknown', icon: '❓' };
      return `<article class="forecast-card">
        <h3>${formatDay(date)}</h3>
        <span class="forecast-icon">${weatherInfo.icon}</span>
        <strong>${weatherInfo.text}</strong>
        <p>${Math.round(daily.temperature_2m_max[index])}° / ${Math.round(daily.temperature_2m_min[index])}°</p>
      </article>`;
    })
    .join('');
}

function renderHourlyForecast(hourly) {
  const hourlyGrid = document.getElementById('hourly-grid');
  const now = new Date();
  const currentHour = now.getHours();
  const currentDate = now.toISOString().split('T')[0];
  
  // Get the next 24 hours of data
  const next24Hours = hourly.time
    .map((time, index) => ({
      time,
      temp: hourly.temperature_2m[index],
      weatherCode: hourly.weathercode[index]
    }))
    .filter(hour => {
      const hourDate = hour.time.split('T')[0];
      const hourTime = new Date(hour.time);
      return hourTime > now && hourTime <= new Date(now.getTime() + 24 * 60 * 60 * 1000);
    })
    .slice(0, 24);
  
  hourlyGrid.innerHTML = next24Hours
    .map(hour => {
      const hourDate = new Date(hour.time);
      const hourFormatted = hourDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
      const weatherInfo = weatherCodeMap[hour.weatherCode] || { text: 'Unknown', icon: '❓' };
      return `<article class="hourly-card">
        <time>${hourFormatted}</time>
        <span class="hourly-icon">${weatherInfo.icon}</span>
        <strong>${Math.round(hour.temp)}°C</strong>
        <small>${weatherInfo.text}</small>
      </article>`;
    })
    .join('');
}

function formatDate(date) {
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
}

function formatDay(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString(undefined, { weekday: 'short' });
}

function formatHour(dateString) {
  const date = new Date(dateString);
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function updateLoadingState(isLoading) {
  if (isLoading) {
    currentTemp.textContent = '--°C';
    currentDescription.textContent = 'Loading…';
    const hourlyGrid = document.getElementById('hourly-grid');
    hourlyGrid.innerHTML = '<article class="hourly-card placeholder"><p>Loading hourly data...</p></article>';
    forecastGrid.innerHTML = '<article class="forecast-card placeholder"><p>Loading weather data...</p></article>';
  }
}

function showError(message) {
  currentLocation.textContent = 'Weather Forecast';
  currentDescription.textContent = message;
  const hourlyGrid = document.getElementById('hourly-grid');
  hourlyGrid.innerHTML = '<article class="hourly-card placeholder"><p>Unable to load hourly forecast.</p></article>';
  forecastGrid.innerHTML = '<article class="forecast-card placeholder"><p>' + message + '</p></article>';
}

window.addEventListener('DOMContentLoaded', () => {
  cityInput.value = 'New York';
  loadWeather('New York');
});
