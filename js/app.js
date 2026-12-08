/* EcoTrack - academic demonstration prototype
   Data is stored in this browser only. This is not production authentication. */
const STORE = {
  users: "ecotrack_users",
  complaints: "ecotrack_complaints",
  announcements: "ecotrack_announcements",
  session: "ecotrack_session"
};
const areas = {
  "Green Valley": [
    ["Monday","Wet waste","7:00 AM – 9:00 AM"],["Wednesday","Wet waste","7:00 AM – 9:00 AM"],["Friday","Wet waste","7:00 AM – 9:00 AM"],
    ["Tuesday","Dry waste","7:00 AM – 9:00 AM"],["Thursday","Dry waste","7:00 AM – 9:00 AM"]
  ],
  "Lakeview": [
    ["Monday","Wet waste","6:30 AM – 8:30 AM"],["Thursday","Wet waste","6:30 AM – 8:30 AM"],
    ["Tuesday","Dry waste","6:30 AM – 8:30 AM"],["Friday","Dry waste","6:30 AM – 8:30 AM"]
  ],
  "Sunrise Nagar": [
    ["Tuesday","Wet waste","7:30 AM – 9:30 AM"],["Thursday","Wet waste","7:30 AM – 9:30 AM"],["Saturday","Wet waste","7:30 AM – 9:30 AM"],
    ["Monday","Dry waste","7:30 AM – 9:30 AM"],["Friday","Dry waste","7:30 AM – 9:30 AM"]
  ],
  "Central Park": [
    ["Monday","Dry waste","8:00 AM – 10:00 AM"],["Wednesday","Dry waste","8:00 AM – 10:00 AM"],["Friday","Dry waste","8:00 AM – 10:00 AM"],
    ["Tuesday","Wet waste","8:00 AM – 10:00 AM"],["Thursday","Wet waste","8:00 AM – 10:00 AM"]
  ]
};
const read = key => JSON.parse(localStorage.getItem(key) || "[]");
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const currentSession = () => JSON.parse(localStorage.getItem(STORE.session) || "null");
const setMessage = (id, text, error=false) => {
  const el = document.getElementById(id);
  if (el) { el.textContent = text; el.classList.toggle("error", error); }
};
const safe = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const makeId = () => "ECO-" + Math.random().toString(36).slice(2,8).toUpperCase();

function renderHeaderAccount() {
  const target = document.getElementById("headerAccount");
  if (!target) return;
  const session = currentSession();
  target.innerHTML = session
    ? `<span class="muted">Hi, ${safe(session.name.split(" ")[0])}</span><button class="button button-outline button-small" id="logoutButton">Sign out</button>`
    : `<a class="button button-outline button-small" href="index.html#access">Resident sign in</a>`;
  document.getElementById("logoutButton")?.addEventListener("click", () => {
    localStorage.removeItem(STORE.session);
    location.href = "index.html";
  });
}

function setupHomeAuth() {
  const tabs = document.querySelectorAll(".tab-button");
  tabs.forEach(tab => tab.addEventListener("click", () => {
    tabs.forEach(t => t.classList.toggle("active", t === tab));
    document.getElementById("loginForm").classList.toggle("hidden", tab.dataset.tab !== "login");
    document.getElementById("registerForm").classList.toggle("hidden", tab.dataset.tab !== "register");
  }));

  document.getElementById("registerForm")?.addEventListener("submit", event => {
    event.preventDefault();
    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim().toLowerCase();
    const area = document.getElementById("registerArea").value;
    const password = document.getElementById("registerPassword").value;
    const users = read(STORE.users);
    if (users.some(user => user.email === email)) return setMessage("registerMessage", "An account with this email already exists.", true);
    users.push({id: makeId(), name, email, area, password, role:"resident"});
    write(STORE.users, users);
    setMessage("registerMessage", "Account created. You can now sign in.");
    event.target.reset();
    document.querySelector('[data-tab="login"]').click();
    document.getElementById("loginEmail").value = email;
  });

  document.getElementById("loginForm")?.addEventListener("submit", event => {
    event.preventDefault();
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const user = read(STORE.users).find(item => item.email === email && item.password === password);
    if (!user) return setMessage("loginMessage", "Email or password is incorrect. Please try again.", true);
    localStorage.setItem(STORE.session, JSON.stringify({id:user.id,name:user.name,email:user.email,area:user.area,role:"resident"}));
    location.href = "schedule.html";
  });
}

function setupSchedule() {
  const select = document.getElementById("areaSelect");
  if (!select) return;
  const session = currentSession();
  if (session?.role === "resident" && areas[session.area]) select.value = session.area;
  const render = () => {
    const area = select.value;
    const rows = areas[area] || [];
    document.getElementById("scheduleRows").innerHTML = rows.map(row =>
      `<tr><td><strong>${row[0]}</strong></td><td>${row[1]}</td><td>${row[2]}</td><td><span class="status-pill ${row[1]==="Wet waste"?"status-green":"status-blue"}">${row[1]==="Wet waste"?"Biodegradable":"Recyclables"}</span></td></tr>`
    ).join("");
    document.getElementById("scheduleSummary").innerHTML = `
      <div class="summary-tile"><small>Selected neighbourhood</small><strong>${safe(area)}</strong></div>
      <div class="summary-tile"><small>Collection days per week</small><strong>${new Set(rows.map(r=>r[0])).size} days</strong></div>
      <div class="summary-tile"><small>Waste categories</small><strong>Wet & dry</strong></div>`;
  };
  select.addEventListener("change", render);
  render();
}

function setupComplaint() {
  const form = document.getElementById("complaintForm");
  if (!form) return;
  const session = currentSession();
  if (session?.role === "resident") {
    document.getElementById("complaintArea").value = session.area;
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    const complaint = {
      id: makeId(),
      userId: session?.role === "resident" ? session.id : null,
      resident: session?.name || "Demonstration resident",
      area: document.getElementById("complaintArea").value,
      type: document.getElementById("complaintType").value,
      date: document.getElementById("complaintDate").value,
      location: document.getElementById("complaintLocation").value.trim(),
      description: document.getElementById("complaintDescription").value.trim(),
      status: "Submitted",
      createdAt: new Date().toISOString(),
      history: [{status:"Submitted", at:new Date().toISOString()}]
    };
    const complaints = read(STORE.complaints);
    complaints.unshift(complaint);
    write(STORE.complaints, complaints);
    form.reset();
    const msg = document.getElementById("complaintMessage");
    msg.innerHTML = `Your report has been submitted. Reference ID: <strong>${safe(complaint.id)}</strong>. <a class="text-link" href="track.html?id=${encodeURIComponent(complaint.id)}">Track it →</a>`;
  });
}

function renderTrackResult(complaint) {
  const result = document.getElementById("trackResult");
  const history = complaint.history || [{status:complaint.status,at:complaint.createdAt}];
  const order = ["Submitted","Under Review","Assigned","Resolved"];
  result.classList.remove("hidden");
  result.innerHTML = `<div class="panel-heading"><div><span class="eyebrow">COMPLAINT DETAILS</span><h2>${safe(complaint.id)}</h2></div><span class="status-pill status-green">${safe(complaint.status)}</span></div>
    <div class="result-meta"><div><small>Neighbourhood</small><strong>${safe(complaint.area)}</strong></div><div><small>Waste category</small><strong>${safe(complaint.type)}</strong></div><div><small>Reported date</small><strong>${safe(complaint.date)}</strong></div></div>
    <p><strong>Issue:</strong> ${safe(complaint.description)}</p><div class="progress-list">${order.map((status,i)=>{
      const done = order.indexOf(complaint.status) >= i;
      const entry = [...history].reverse().find(h=>h.status===status);
      return `<div class="progress-step"><span class="progress-dot" style="${done?"":"background:#f0f2f0;color:#9aa39d"}">${done?"✓":i+1}</span><span><strong>${status}</strong><small>${entry ? new Date(entry.at).toLocaleString() : (done?"Status reached":"Waiting for previous step")}</small></span></div>`;
    }).join("")}</div>`;
}
function setupTrack() {
  const form = document.getElementById("trackForm");
  if (!form) return;
  const input = document.getElementById("trackId");
  const params = new URLSearchParams(location.search);
  if (params.get("id")) { input.value = params.get("id"); find(); }
  function find() {
    const id = input.value.trim().toUpperCase();
    const complaint = read(STORE.complaints).find(item=>item.id===id);
    if (!complaint) {
      document.getElementById("trackResult").classList.add("hidden");
      return setMessage("trackMessage","No complaint found with that reference ID in this browser.",true);
    }
    setMessage("trackMessage","");
    renderTrackResult(complaint);
  }
  form.addEventListener("submit", event=>{event.preventDefault();find();});
}

function setupAdmin() {
  const loginForm = document.getElementById("adminLoginForm");
  if (!loginForm) return;
  const loginSection = document.getElementById("adminLoginSection");
  const dashboard = document.getElementById("adminDashboard");
  const isAdmin = () => currentSession()?.role === "admin";
  const showDashboard = () => {
    loginSection.classList.add("hidden"); dashboard.classList.remove("hidden");
    renderAdmin();
  };
  if (isAdmin()) showDashboard();
  loginForm.addEventListener("submit", event => {
    event.preventDefault();
    const username = document.getElementById("adminUsername").value.trim();
    const password = document.getElementById("adminPassword").value;
    if (username !== "admin" || password !== "EcoTrack@123") return setMessage("adminLoginMessage","Invalid administrator credentials.",true);
    localStorage.setItem(STORE.session,JSON.stringify({name:"Administrator",role:"admin"}));
    showDashboard();
  });
  document.getElementById("adminLogout")?.addEventListener("click",()=>{
    localStorage.removeItem(STORE.session); location.reload();
  });
  document.getElementById("refreshAdmin")?.addEventListener("click",renderAdmin);
  document.getElementById("announcementForm")?.addEventListener("submit",event=>{
    event.preventDefault();
    const list=read(STORE.announcements);
    list.unshift({area:document.getElementById("announcementArea").value,text:document.getElementById("announcementText").value.trim(),date:new Date().toISOString()});
    write(STORE.announcements,list); event.target.reset(); renderAnnouncements();
  });
  function renderAdmin() {
    const complaints=read(STORE.complaints), users=read(STORE.users);
    document.getElementById("totalCount").textContent=complaints.length;
    document.getElementById("openCount").textContent=complaints.filter(c=>c.status!=="Resolved").length;
    document.getElementById("resolvedCount").textContent=complaints.filter(c=>c.status==="Resolved").length;
    document.getElementById("residentCount").textContent=users.length;
    const tbody=document.getElementById("adminComplaintRows");
    document.getElementById("adminEmpty").classList.toggle("hidden",complaints.length>0);
    tbody.innerHTML=complaints.map(c=>`<tr><td><strong>${safe(c.id)}</strong></td><td>${safe(c.area)}</td><td>${safe(c.type)}</td><td title="${safe(c.description)}">${safe(c.description.slice(0,34))}${c.description.length>34?"…":""}</td><td><span class="status-pill status-green">${safe(c.status)}</span></td><td><select data-id="${safe(c.id)}" class="status-select">${["Submitted","Under Review","Assigned","Resolved"].map(s=>`<option ${c.status===s?"selected":""}>${s}</option>`).join("")}</select></td></tr>`).join("");
    tbody.querySelectorAll(".status-select").forEach(select=>select.addEventListener("change",()=>{
      const all=read(STORE.complaints), item=all.find(c=>c.id===select.dataset.id);
      if(item){item.status=select.value;item.history=item.history||[];item.history.push({status:select.value,at:new Date().toISOString()});write(STORE.complaints,all);renderAdmin();}
    }));
    renderAnnouncements();
  }
  function renderAnnouncements(){
    const list=read(STORE.announcements);
    document.getElementById("announcementList").innerHTML=list.map(a=>`<div class="announcement-item"><span><strong>${safe(a.area)}:</strong> ${safe(a.text)}</span><small>${new Date(a.date).toLocaleDateString()}</small></div>`).join("") || `<p class="muted">No announcements published yet.</p>`;
  }
}

document.addEventListener("DOMContentLoaded",()=>{
  renderHeaderAccount();
  setupHomeAuth();
  setupSchedule();
  setupComplaint();
  setupTrack();
  setupAdmin();
});
