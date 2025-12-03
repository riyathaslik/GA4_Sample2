// Simple rule-based chatbot + fertilizer calculator + weather integration
const OPENWEATHER_API_KEY = 'OPENWEATHER_API_KEY'; // <-- put your OpenWeatherMap API key here

document.addEventListener('DOMContentLoaded', () => {
  // Auth guard
  const current = JSON.parse(localStorage.getItem('agri_current')||'null');
  if (!current){
    // if not logged in, allow demo but warn
    console.warn('No logged in user. Proceeding as demo (local only).');
  }

  // Chat
  const chatWindow = document.getElementById('chatWindow');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');

  function addMessage(text, from='bot'){
    const div = document.createElement('div');
    div.className = 'message ' + (from === 'me' ? 'me' : 'bot');
    div.textContent = text;
    chatWindow.appendChild(div);
    chatWindow.scrollTop = chatWindow.scrollHeight;
  }

  // seed
  addMessage('Hello! I am AgriBot — I can help with fertilizer, watering, and disease guidance. Try asking: "How much fertilizer for 1 acre of rice?"');

  // Simple knowledge base (extendable)
  const kb = [
    {patterns: [/fertil/i, /how much/i, /per acre/i], handler: (txt) => simpleFertilizerHandler(txt)},
    {patterns: [/soil/i, /ph/i], handler: ()=> 'Soil pH varies by crop. Use a soil test kit for accurate measurement. For many vegetables pH 6.0-7.0 is ideal.'},
    {patterns: [/water/i, /irrigat/i], handler: ()=> 'Water needs depend on crop and growth stage. For example, rice requires standing water during much of vegetative stage; vegetables need regular shallow watering.'},
    {patterns: [/diseas/i, /leaf/i, /spot/i], handler: ()=> 'For leaf spots, take a clear photo of the afflicted leaf; symptoms such as yellow halos, spots, or powdery growth suggest different diseases. You can upload an image (Upload area) for later model use.'},
    {patterns: [/hello|hi|hey/], handler: ()=> 'Hi! How can I help your crop today?'},
    {patterns: [/thank/i], handler: ()=> 'You\'re welcome — happy to help!'}
  ];

  function answerQuery(text){
    const t = text.toLowerCase();
    for (const item of kb){
      if (item.patterns.some(p => p.test(t))){
        return item.handler(text);
      }
    }
    // fallback heuristics
    if (/how much fertilizer/i.test(text)){
      return simpleFertilizerHandler(text);
    }
    return "Sorry — I don't have a direct answer for that yet. Try asking about fertilizer, water, or soil tests.";
  }

  function simpleFertilizerHandler(text){
    // Parse area if mentioned
    const m = text.match(/([\d\.]+)\s*(acre|acres|hectare|ha|sqm|m2|m²)/i);
    let areaAc = 1;
    if (m){
      const val = parseFloat(m[1]);
      const unit = (m[2]||'').toLowerCase();
      if (unit.startsWith('ha')) areaAc = val * 2.47105;
      else if (unit.startsWith('m')) areaAc = val / 4046.86;
      else areaAc = val;
    }
    // estimate example: For rice, recommended NPK per acre (example rough values)
    let crop = 'rice';
    if (/wheat/i.test(text)) crop='wheat';
    if (/maize|corn/i.test(text)) crop='maize';
    // rough baseline (these are example/educational figures; consult agronomist for exact values)
    const baseline = { rice: {N: 80, P:40, K:40}, wheat:{N:100,P:50,K:40}, maize:{N:120,P:60,K:60}, tomato:{N:90,P:50,K:60} };
    const b = baseline[crop]||baseline['rice'];
    const res = { N: Math.round(b.N * areaAc), P: Math.round(b.P * areaAc), K: Math.round(b.K * areaAc) };
    return `Estimated fertilizer for ${areaAc.toFixed(2)} acre(s) of ${crop}: N ${res.N} kg, P ${res.P} kg, K ${res.K} kg. (This is a guideline — confirm with local recommendations.)`;
  }

  chatForm.addEventListener('submit', e => {
    e.preventDefault();
    const txt = chatInput.value.trim();
    if (!txt) return;
    addMessage(txt, 'me');
    chatInput.value = '';
    // small delay for bot
    setTimeout(()=> {
      const ans = answerQuery(txt);
      addMessage(typeof ans === 'string' ? ans : String(ans));
    }, 500);
  });

  // Fertilizer quick calculator UI
  document.getElementById('calcFert').addEventListener('click', () => {
    const area = parseFloat(document.getElementById('fert-area').value) || 1;
    const crop = document.getElementById('fert-crop').value;
    // reuse handler text
    const q = `fertilizer per acre ${crop} for ${area} acre`;
    addMessage(q, 'me');
    setTimeout(()=> addMessage(simpleFertilizerHandler(q)), 400);
  });

  // Image upload preview (placeholder for model integration)
  const leafUpload = document.getElementById('leafUpload');
  const uploadPreview = document.getElementById('uploadPreview');
  leafUpload.addEventListener('change', (ev) => {
    const f = ev.target.files[0];
    if (!f) { uploadPreview.textContent = 'No image uploaded'; return; }
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => URL.revokeObjectURL(url);
    img.src = url;
    img.style.maxWidth = '100%';
    img.style.borderRadius = '8px';
    uploadPreview.innerHTML = '';
    uploadPreview.appendChild(img);
    addMessage('Image uploaded. (Model integration pending — will send to backend when available.)');
  });

  // Weather
  const getWeatherBtn = document.getElementById('getWeather');
  const weatherResult = document.getElementById('weatherResult');

  getWeatherBtn.addEventListener('click', async () => {
    weatherResult.textContent = 'Locating...';
    if (!navigator.geolocation) {
      weatherResult.textContent = 'Geolocation not supported by your browser.';
      return;
    }
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      try {
        if (!OPENWEATHER_API_KEY || OPENWEATHER_API_KEY === 'OPENWEATHER_API_KEY'){
          weatherResult.innerHTML = `<div class="muted">No API key provided. To fetch real weather, put your OpenWeatherMap API key in dashboard.js (OPENWEATHER_API_KEY).</div>`;
          return;
        }
        const resp = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${OPENWEATHER_API_KEY}`);
        if (!resp.ok) throw new Error('Weather API error');
        const data = await resp.json();
        weatherResult.innerHTML = `
          <strong>${data.name || 'Your Location'}</strong>
          <div>Weather: ${data.weather[0].main} — ${data.weather[0].description}</div>
          <div>Temp: ${data.main.temp} °C (feels ${data.main.feels_like} °C)</div>
          <div>Humidity: ${data.main.humidity}%</div>
          <div>Wind: ${data.wind.speed} m/s</div>
        `;
      } catch (err){
        weatherResult.textContent = 'Failed to fetch weather: ' + err.message;
      }
    }, (err) => {
      weatherResult.textContent = 'Unable to retrieve location: ' + err.message;
    });
  });

  // Logout button
  document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('agri_current');
    window.location.href = 'index.html';
  });
});
