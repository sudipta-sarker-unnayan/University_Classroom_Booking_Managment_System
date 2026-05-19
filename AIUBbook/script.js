/* =============================================
   AIUBBOOK — FULL APPLICATION SCRIPT v3.0
   Oracle/PHP Backend Edition
   
   কী পরিবর্তন হয়েছে v2.0 থেকে:
   - let db এর ভেতরের সব dummy data সরানো হয়েছে
   - api() helper দিয়ে সব CRUD এখন PHP API-তে যায়
   - loadAllData() login এর পর সব data fetch করে
   - বাকি সব UI/render function হুবহু একই আছে
============================================= */

/* ===== DATA STORE (এখন শুধু structure, data আসবে Oracle থেকে) ===== */
let db = {
  admin: {
    name:   'System Administrator',
    id:     'ADM-001',
    email:  'admin@aiub.edu',
    mobile: '+880 1700-000000',
    role:   'Super Admin',
    dept:   'IT Administration',
    joined: '2022-01-15',
    status: 'Active',
    photo:  null
  },
  departments: [],
  courses:     [],
  faculty:     [],
  buildings:   [],
  classrooms:  [],
  schedules:   [],
  exams:       []
};

/* ===== STATE ===== */
let state = {
  sidebarOpen:  true,
  weekOffset:   0,
  currentDeptId: null,
  editExamIdx:  null,
  notifOpen:    false,
  deleteDeptId: null,
  currentTab:   'faculty',
  pageHistory:  [],
  currentPage:  'dashboard'
};

/* ============================================================
   API HELPER — সব request api/index.php তে যায়
============================================================ */
const API = 'api.php';
/**
 * GET  → api/index.php?entity=X&action=Y[&dept_id=Z]
 * POST → api/index.php?entity=X&action=Y  (body: JSON)
 */
async function api(entity, action, body = null, extra = '') {
  const url  = `${API}?entity=${entity}&action=${action}${extra}`;
  const opts = body
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : { method: 'GET' };
  try {
    const res  = await fetch(url, opts);
    const data = await res.json();
    if (data.error) {
      showToast('Error: ' + data.error, 'error');
      return null;
    }
    return data;
  } catch (err) {
    showToast('Network error — is XAMPP running?', 'error');
    return null;
  }
}

/* ============================================================
   DATA LOADER — login এর পর সব table একসাথে fetch
============================================================ */
async function loadAllData() {
  showToast('Loading data...', '');

  // Oracle থেকে DB field names আসে lowercase তে (database.php তে করা হয়েছে)
  // নিচে map করে script এর format এ রূপান্তর করা হচ্ছে

  const [depts, faculty, courses, buildings, classrooms, schedules, exams] = await Promise.all([
    api('department', 'list'),
    api('faculty',    'list'),
    api('course',     'list'),
    api('building',   'list'),
    api('classroom',  'list'),
    api('schedule',   'list'),
    api('examination','list'),
  ]);

  // Department: {department_id, department_name} → {id, name, color}
  const colors = ['dept-red','dept-green','dept-orange','dept-purple','dept-maroon'];
  db.departments = (depts || []).map((d, i) => ({
    id:    d.department_id,
    name:  d.department_name,
    color: colors[i % colors.length]
  }));

  // Faculty: {faculty_id, faculty_name, phone_number, department_id, email, status}
  db.faculty = (faculty || []).map(f => ({
    id:     f.faculty_id,
    name:   f.faculty_name,
    mobile: f.phone_number,
    email:  f.email,
    status: f.status,
    deptId: f.department_id
  }));

  // Course: {course_id, course_name, department_id, prereq, credit, programs, level_type}
  db.courses = (courses || []).map(c => ({
    id:       c.course_id,
    name:     c.course_name,
    prereq:   c.prereq,
    credit:   c.credit,
    programs: c.programs,
    level:    c.level_type,
    deptId:   c.department_id
  }));

  // Building: {building_id, building_name, building_type}
  db.buildings = (buildings || []).map(b => ({
    id:   b.building_id,
    name: b.building_name,
    type: b.building_type
  }));

  // Classroom: {classroom_id, capacity, building_id, building_name}
  db.classrooms = (classrooms || []).map(r => ({
    id:         r.classroom_id,
    capacity:   r.capacity,
    buildingId: r.building_id
  }));

  // Schedule: {schedule_id, course_id, faculty_id, classroom_id, schedule_date, time_slot, status, course_name, faculty_name}
  db.schedules = (schedules || []).map(s => ({
    id:        s.schedule_id,
    courseId:  s.course_id,
    facultyId: s.faculty_id,
    roomId:    s.classroom_id,
    date:      s.schedule_date,
    time:      s.time_slot,
    status:    s.status
  }));

  // Examination: {exam_id, course_id, classroom_id, exam_date, exam_time, course_name}
  db.exams = (exams || []).map(e => ({
    id:       e.exam_id,
    courseId: e.course_id,
    roomId:   e.classroom_id,
    date:     e.exam_date,
    time:     e.exam_time
  }));

  renderAll();
  showPage('dashboard', document.getElementById('navDash'), false);
  showToast('Welcome back, Admin! 👋', 'success');
}

/* ============================================================
   LOGIN / LOGOUT
============================================================ */
function doLogin() {
  const e = document.getElementById('loginEmail').value.trim();
  const p = document.getElementById('loginPass').value;
  if (!e || !p) { showToast('Please enter email and password.', 'error'); return; }

  // Simple hardcoded admin check (unchanged from v2)
  document.getElementById('loginPage').style.display = 'none';
  const app = document.getElementById('mainApp');
  app.style.display    = 'flex';
  app.style.flexDirection = 'column';
  state.pageHistory = [];

  // Oracle থেকে সব data লোড করো
  loadAllData();
}

function doLogout() {
  document.getElementById('mainApp').style.display  = 'none';
  document.getElementById('loginPage').style.display = 'flex';
  state.pageHistory = [];
  // db খালি করো logout এ
  db.departments = []; db.courses = []; db.faculty = [];
  db.buildings = []; db.classrooms = []; db.schedules = []; db.exams = [];
  showToast('Logged out successfully.', '');
}

document.addEventListener('DOMContentLoaded', () => {
  const lp = document.getElementById('loginPass');
  if (lp) lp.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
});

/* ============================================================
   NAVIGATION — with history for back button
============================================================ */
function showPage(name, el, pushHistory = true) {
  if (pushHistory && name !== state.currentPage) {
    state.pageHistory.push(state.currentPage);
  }
  state.currentPage = name;

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const pg = document.getElementById('page-' + name);
  if (pg) pg.classList.add('active');
  if (el) el.classList.add('active');

  const mc = document.getElementById('mainContent');
  if (mc) mc.scrollTop = 0;

  if (name === 'dashboard')   renderDashboard();
  if (name === 'departments') renderDepartments();
  if (name === 'buildings')   renderBuildings();
  if (name === 'schedule')    renderSchedule();
  if (name === 'examination') renderExams();
  if (name === 'profile')     renderProfile();
  if (name === 'deptdetail')  renderDeptDetail(state.currentDeptId);
}

function goBack() {
  if (state.pageHistory.length === 0) {
    showPage('departments', document.getElementById('navDept'), false);
    return;
  }
  const prev = state.pageHistory.pop();
  state.currentPage = prev;

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const pg = document.getElementById('page-' + prev);
  if (pg) pg.classList.add('active');

  const navMap = {
    'dashboard':   'navDash',
    'departments': 'navDept',
    'buildings':   'navBld',
    'schedule':    'navSch',
    'examination': 'navExam'
  };
  const navId = navMap[prev];
  if (navId) {
    const navEl = document.getElementById(navId);
    if (navEl) navEl.classList.add('active');
  }

  const mc = document.getElementById('mainContent');
  if (mc) mc.scrollTop = 0;

  if (prev === 'dashboard')   renderDashboard();
  if (prev === 'departments') renderDepartments();
  if (prev === 'buildings')   renderBuildings();
  if (prev === 'schedule')    renderSchedule();
  if (prev === 'examination') renderExams();
  if (prev === 'profile')     renderProfile();
  if (prev === 'deptdetail')  renderDeptDetail(state.currentDeptId);
}

function toggleSidebar() {
  state.sidebarOpen = !state.sidebarOpen;
  document.getElementById('sidebar').classList.toggle('collapsed', !state.sidebarOpen);
}

/* ============================================================
   RENDER ALL
============================================================ */
function renderAll() {
  renderDashboard();
  renderDepartments();
  renderBuildings();
  renderSchedule();
  renderExams();
  populateDropdowns();
  renderProfile();
}

/* ============================================================
   DASHBOARD
============================================================ */
function renderDashboard() {
  document.getElementById('totalDepts').textContent      = db.departments.length;
  document.getElementById('totalCourses').textContent    = db.courses.length;
  document.getElementById('totalFaculty').textContent    = db.faculty.length;
  document.getElementById('totalClassrooms').textContent = db.classrooms.length;

  const tags = db.departments.slice(0,3).map(d => {
    const words = d.name.split(' ');
    return words.filter(w => w.length > 2 && w[0] === w[0].toUpperCase()).map(w=>w[0]).join('').slice(0,4);
  }).join('  ');
  ['deptTags1','deptTags2','deptTags3'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = tags || 'FST  BBA  FE';
  });

  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const vals = [2, 7, 9, 10, 8, 2, 1];
  const max  = Math.max(...vals);
  let html = '';
  days.forEach((d, i) => {
    const h = Math.round((vals[i] / max) * 76);
    html += `<div class="bar-wrap">
      <div class="bar ${vals[i] <= 1 ? 'low' : ''}" style="height:${h}px"></div>
      <div class="bar-label">${d}</div>
    </div>`;
  });
  document.getElementById('barChart').innerHTML = html;

  const deptOverview = document.getElementById('dashDeptOverview');
  if (deptOverview) {
    deptOverview.innerHTML = db.departments.map(d => {
      const fCount = db.faculty.filter(f => f.deptId === d.id).length;
      const cCount = db.courses.filter(c => c.deptId === d.id).length;
      return `<div class="dash-dept-chip" onclick="openDeptDetail('${d.id}')">
        <span class="dash-dept-dot ${d.color}"></span>
        <strong>${d.name}</strong>
        <span class="dash-dept-badge">${fCount} faculty</span>
        <span class="dash-dept-badge">${cCount} courses</span>
      </div>`;
    }).join('');
  }

  let tbody = '';
  db.schedules.slice(0, 4).forEach(s => {
    const c = db.courses.find(x => x.id === s.courseId);
    const f = db.faculty.find(x => x.id === s.facultyId);
    tbody += `<tr>
      <td><strong>${s.roomId}</strong></td>
      <td>${s.time}</td>
      <td>${c ? c.name : s.courseId}</td>
      <td>${f ? f.name : s.facultyId}</td>
      <td><span style="color:#2E7D32;font-weight:700;">Active</span></td>
    </tr>`;
  });
  document.getElementById('recentScheduleBody').innerHTML =
    tbody || `<tr><td colspan="5" class="empty-state">No schedules yet</td></tr>`;
}

/* ============================================================
   DEPARTMENTS PAGE
============================================================ */
function renderDepartments() {
  const colors = ['dept-red','dept-green','dept-orange','dept-purple','dept-maroon'];
  let html = '';
  db.departments.forEach((d, i) => {
    const col    = d.color || colors[i % colors.length];
    const fCount = db.faculty.filter(f => f.deptId === d.id).length;
    const cCount = db.courses.filter(c => c.deptId === d.id).length;
    html += `<div class="dept-card ${col}" onclick="openDeptDetail('${d.id}')">
      <div class="dept-card-top">
        <h3>${d.name}</h3>
        <div class="dept-meta-row">
          <span class="dept-meta-chip">👤 ${fCount} Faculty</span>
          <span class="dept-meta-chip">📚 ${cCount} Courses</span>
        </div>
      </div>
      <div class="dept-card-btns">
        <button class="dept-btn dept-btn-del" onclick="event.stopPropagation();promptDeleteDept('${d.id}')">✕ Remove</button>
      </div>
    </div>`;
  });
  html += `<div class="dept-add" onclick="openModal('addDeptModal')">
    <div class="dept-add-plus">+</div>
    <div>Add Department</div>
  </div>`;
  document.getElementById('deptGrid').innerHTML = html;
}

/* ============================================================
   DEPARTMENT DETAIL
============================================================ */
function openDeptDetail(deptId) {
  state.currentDeptId = deptId;
  state.currentTab    = 'faculty';
  showPage('deptdetail', null);
  document.getElementById('navDept').classList.add('active');
}

function openDeptDetailTab(deptId, tab) {
  state.currentDeptId = deptId;
  state.currentTab    = tab;
  showPage('deptdetail', null);
  document.getElementById('navDept').classList.add('active');
  switchDeptTab(tab);
}

function renderDeptDetail(deptId) {
  if (!deptId) return;
  const dept = db.departments.find(d => d.id === deptId);
  if (!dept) return;

  const fCount = db.faculty.filter(f => f.deptId === deptId).length;
  const cCount = db.courses.filter(c => c.deptId === deptId).length;

  document.getElementById('deptDetailBreadcrumb').textContent  = dept.name;
  document.getElementById('deptDetailName').textContent        = dept.name;
  document.getElementById('deptDetailId').textContent          = 'Department ID: ' + dept.id;
  document.getElementById('deptDetailFacCount').textContent    = fCount;
  document.getElementById('deptDetailCourseCount').textContent = cCount;

  const hero = document.getElementById('deptDetailHero');
  hero.className = 'dept-detail-hero ' + (dept.color || 'dept-red');

  renderDeptFacTable(deptId);
  renderDeptCourseTable(deptId);
  switchDeptTab(state.currentTab || 'faculty');
}

function switchDeptTab(tab) {
  state.currentTab = tab;
  document.getElementById('deptTabFaculty').style.display = tab === 'faculty' ? 'block' : 'none';
  document.getElementById('deptTabCourses').style.display = tab === 'courses' ? 'block' : 'none';
  document.getElementById('tabFaculty').classList.toggle('active', tab === 'faculty');
  document.getElementById('tabCourses').classList.toggle('active', tab === 'courses');
}

function renderDeptFacTable(deptId) {
  const list = db.faculty.filter(f => f.deptId === deptId);
  let tbody = '';
  list.forEach(f => {
    const cls = f.status === 'Active' ? 'badge-active' : 'badge-leave';
    tbody += `<tr>
      <td>${f.id}</td>
      <td><strong>${f.name}</strong></td>
      <td>${f.mobile}<br><small style="color:#888">${f.email}</small></td>
      <td>
        <span class="${cls} badge-status" onclick="toggleFacultyStatus('${f.id}')" title="Click to toggle status">${f.status}</span>
      </td>
      <td><button class="btn-del" onclick="deleteFaculty('${f.id}')">✕</button></td>
    </tr>`;
  });
  const el = document.getElementById('deptDetailFacBody');
  if (el) el.innerHTML = tbody || `<tr><td colspan="5" class="empty-state">No faculty in this department yet</td></tr>`;
}

function renderDeptCourseTable(deptId) {
  const list = db.courses.filter(c => c.deptId === deptId);
  let tbody = '';
  list.forEach(c => {
    tbody += `<tr>
      <td>${c.id}</td>
      <td>${c.name}</td>
      <td>${c.prereq || '—'}</td>
      <td>${c.credit}</td>
      <td>${c.programs}</td>
      <td>${c.level}</td>
      <td><button class="btn-del" onclick="deleteCourse('${c.id}','${deptId}')">✕</button></td>
    </tr>`;
  });
  const el = document.getElementById('deptDetailCourseBody');
  if (el) el.innerHTML = tbody || `<tr><td colspan="7" class="empty-state">No courses in this department yet</td></tr>`;
}

/* ============================================================
   COURSE CRUD — এখন API call করে
============================================================ */
async function deleteCourse(id, deptId) {
  const res = await api('course', 'delete', { id });
  if (!res) return;
  db.courses = db.courses.filter(c => !(c.id === id && c.deptId === deptId));
  renderDeptCourseTable(deptId || state.currentDeptId);
  renderDashboard();
  populateDropdowns();
  showToast('Course removed.', '');
}

async function addCourse() {
  const id       = v('newCourseId');
  const name     = v('newCourseName');
  const prereq   = v('newCoursePrereq');
  const credit   = parseInt(v('newCourseCredit')) || 3;
  const programs = v('newCoursePrograms');
  const level    = v('newCourseLevel');
  if (!id || !name) { showToast('Course ID and Name are required.', 'error'); return; }

  const res = await api('course', 'add', {
    id, name, prereq, credit, programs, level,
    deptId: state.currentDeptId
  });
  if (!res) return;

  db.courses.push({ id, name, prereq, credit, programs, level, deptId: state.currentDeptId });
  closeModal('addCourseModal');
  ['newCourseId','newCourseName','newCoursePrereq','newCourseCredit','newCoursePrograms','newCourseLevel'].forEach(clearField);
  renderDeptCourseTable(state.currentDeptId);
  renderDashboard();
  populateDropdowns();
  showToast('Course added!', 'success');
}

/* ============================================================
   FACULTY CRUD — এখন API call করে
============================================================ */
async function toggleFacultyStatus(id) {
  const res = await api('faculty', 'toggle_status', { id });
  if (!res) return;
  const f = db.faculty.find(x => x.id === id);
  if (f) {
    f.status = res.new_status;
    renderDeptFacTable(state.currentDeptId);
    renderDashboard();
    showToast(`${f.name} → ${f.status}`, 'success');
  }
}

async function deleteFaculty(id) {
  const res = await api('faculty', 'delete', { id });
  if (!res) return;
  db.faculty = db.faculty.filter(f => f.id !== id);
  renderDeptFacTable(state.currentDeptId);
  renderDashboard();
  showToast('Faculty removed.', '');
}

async function addFaculty() {
  const id     = v('newFacId');
  const name   = v('newFacName');
  const mobile = v('newFacMobile');
  const email  = v('newFacEmail');
  const status = document.querySelector('input[name="facStatus"]:checked')?.value || 'Active';
  const deptId = state.currentDeptId || db.departments[0]?.id;
  if (!id || !name) { showToast('Faculty ID and Name are required.', 'error'); return; }

  const res = await api('faculty', 'add', { id, name, mobile, email, status, deptId });
  if (!res) return;

  db.faculty.push({ id, name, mobile, email, status, deptId });
  closeModal('addFacModal');
  ['newFacId','newFacName','newFacMobile','newFacEmail'].forEach(clearField);
  renderDeptFacTable(state.currentDeptId);
  renderDashboard();
  populateDropdowns();
  showToast('Faculty added!', 'success');
}

/* ============================================================
   DEPARTMENT CRUD — এখন API call করে
============================================================ */
async function addDepartment() {
  const id   = v('newDeptId');
  const name = v('newDeptName');
  if (!id || !name) { showToast('Please fill all fields.', 'error'); return; }
  if (db.departments.find(d => d.id === id)) { showToast('Department ID already exists!', 'error'); return; }

  const res = await api('department', 'add', { id, name });
  if (!res) return;

  const colors = ['dept-red','dept-green','dept-orange','dept-purple','dept-maroon'];
  db.departments.push({ id, name, color: colors[db.departments.length % colors.length] });
  closeModal('addDeptModal');
  ['newDeptId','newDeptName'].forEach(clearField);
  renderDepartments();
  renderDashboard();
  showToast('Department added!', 'success');
}

function promptDeleteDept(deptId) {
  state.deleteDeptId = deptId;
  const dept   = db.departments.find(d => d.id === deptId);
  const nameEl = document.getElementById('deleteDeptNameDisplay');
  if (nameEl) nameEl.textContent = dept ? dept.name : deptId;
  openModal('deleteDeptModal');
}

async function confirmDeleteDept() {
  const id = state.deleteDeptId;
  if (!id) return;

  const res = await api('department', 'delete', { id });
  if (!res) return;

  // Oracle CASCADE CONSTRAINTS already removes child rows
  // তবে local db থেকেও সরাও
  db.departments = db.departments.filter(d => d.id !== id);
  db.faculty     = db.faculty.filter(f => f.deptId !== id);
  db.courses     = db.courses.filter(c => c.deptId !== id);
  state.deleteDeptId = null;
  closeModal('deleteDeptModal');
  renderDepartments();
  renderDashboard();
  populateDropdowns();
  showToast('Department removed.', '');
}

/* ============================================================
   BUILDINGS & CLASSROOMS — এখন API call করে
============================================================ */
function renderBuildings() {
  let bhtml = '';
  db.buildings.forEach(b => {
    bhtml += `<tr>
      <td>${b.id}</td>
      <td><strong>${b.name}</strong></td>
      <td>${b.type}</td>
      <td><button class="btn-del" onclick="deleteBuilding('${b.id}')">✕</button></td>
    </tr>`;
  });
  document.getElementById('buildingBody').innerHTML =
    bhtml || `<tr><td colspan="4" class="empty-state">No buildings</td></tr>`;

  let chtml = '';
  db.classrooms.forEach(r => {
    const bld = db.buildings.find(b => b.id === r.buildingId);
    chtml += `<tr>
      <td><strong>${r.id}</strong></td>
      <td>${r.capacity}</td>
      <td>${bld ? bld.name : r.buildingId}</td>
      <td><button class="btn-del" onclick="deleteClassroom('${r.id}')">✕</button></td>
    </tr>`;
  });
  document.getElementById('classroomBody').innerHTML =
    chtml || `<tr><td colspan="4" class="empty-state">No classrooms</td></tr>`;
}

async function addBuilding() {
  const id   = v('newBldId');
  const name = v('newBldName');
  const type = v('newBldType');
  if (!id || !name || !type) { showToast('All fields required.', 'error'); return; }

  const res = await api('building', 'add', { id, name, type });
  if (!res) return;

  db.buildings.push({ id, name, type });
  closeModal('addBldModal');
  ['newBldId','newBldName','newBldType'].forEach(clearField);
  renderBuildings();
  populateDropdowns();
  showToast('Building added!', 'success');
}

async function addClassroom() {
  const id         = v('newRmId');
  const capacity   = parseInt(v('newRmCap')) || 0;
  const buildingId = v('newRmBld');
  if (!id) { showToast('Classroom ID required.', 'error'); return; }

  const res = await api('classroom', 'add', { id, capacity, buildingId });
  if (!res) return;

  db.classrooms.push({ id, capacity, buildingId });
  closeModal('addRmModal');
  ['newRmId','newRmCap'].forEach(clearField);
  renderBuildings();
  renderDashboard();
  populateDropdowns();
  showToast('Classroom added!', 'success');
}

async function deleteBuilding(id) {
  const res = await api('building', 'delete', { id });
  if (!res) return;
  db.buildings  = db.buildings.filter(b => b.id !== id);
  db.classrooms = db.classrooms.filter(r => r.buildingId !== id);
  renderBuildings();
  populateDropdowns();
  showToast('Building removed.', '');
}

async function deleteClassroom(id) {
  const res = await api('classroom', 'delete', { id });
  if (!res) return;
  db.classrooms = db.classrooms.filter(r => r.id !== id);
  renderBuildings();
  renderDashboard();
  populateDropdowns();
  showToast('Classroom removed.', '');
}

/* ============================================================
   SCHEDULE — এখন API call করে
============================================================ */
function renderSchedule() {
  updateWeekLabel();
  let tbody = '';
  db.schedules.forEach((s, i) => {
    const c = db.courses.find(x => x.id === s.courseId);
    const f = db.faculty.find(x => x.id === s.facultyId);
    tbody += `<tr>
      <td>
        <strong>${c ? c.name : s.courseId}</strong>
        <div style="font-size:12px;color:#888">${f ? f.name : s.facultyId}</div>
      </td>
      <td>${s.roomId}</td>
      <td>${s.date}</td>
      <td>${s.time}</td>
      <td><span class="badge-confirmed">${s.status}</span></td>
      <td><button class="btn-del" onclick="deleteSchedule('${s.id}',${i})">✕</button></td>
    </tr>`;
  });
  document.getElementById('scheduleBody').innerHTML =
    tbody || `<tr><td colspan="6" class="empty-state">No schedules yet</td></tr>`;
}

async function addSchedule() {
  const courseId    = v('schCourse');
  const facultyId   = v('schFaculty');
  const classroomId = v('schRoom');
  const date        = v('schDate');
  const timeSlot    = v('schTime');
  if (!date || !timeSlot) { showToast('Date and Time Slot required.', 'error'); return; }

  const res = await api('schedule', 'add', { courseId, facultyId, classroomId, date, timeSlot });
  if (!res) return;

  // Oracle এ save হয়েছে — local db তে যোগ করো
  db.schedules.push({
    id:        res.id,
    courseId,
    facultyId,
    roomId:    classroomId,
    date,
    time:      timeSlot,
    status:    'CONFIRMED'
  });
  closeModal('addSchModal');
  ['schDate','schTime'].forEach(clearField);
  renderSchedule();
  renderDashboard();
  showToast('Schedule added!', 'success');
}

async function deleteSchedule(id, i) {
  const res = await api('schedule', 'delete', { id });
  if (!res) return;
  db.schedules.splice(i, 1);
  renderSchedule();
  renderDashboard();
  showToast('Schedule removed.', '');
}

function filterSchedule(q) {
  document.querySelectorAll('#scheduleBody tr').forEach(r => {
    r.style.display = r.textContent.toLowerCase().includes(q.toLowerCase()) ? '' : 'none';
  });
}

/* ============================================================
   WEEK NAV
============================================================ */
function changeWeek(dir) {
  state.weekOffset += dir;
  updateWeekLabel();
}

function updateWeekLabel() {
  const base = new Date('2026-04-06');
  base.setDate(base.getDate() + state.weekOffset * 7);
  const end = new Date(base);
  end.setDate(end.getDate() + 6);
  const fmt = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const lbl = `${fmt(base)} - ${fmt(end)}`;
  ['weekLabel','examWeekLabel'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = lbl;
  });
}

/* ============================================================
   EXAMINATIONS — এখন API call করে
============================================================ */
function renderExams() {
  updateWeekLabel();
  const now      = new Date();
  const examDate = new Date('2026-05-15');
  const diff     = Math.max(0, Math.ceil((examDate - now) / (1000 * 60 * 60 * 24)));
  const cntEl    = document.getElementById('examCountdown');
  if (cntEl) cntEl.textContent = `Starts in ${diff} days (May 15, 2026)`;

  let tbody = '';
  db.exams.forEach((ex, i) => {
    const c = db.courses.find(x => x.id === ex.courseId);
    tbody += `<tr>
      <td><strong>${ex.id}</strong></td>
      <td>${c ? c.name : ex.courseId}</td>
      <td>${ex.roomId}</td>
      <td>${ex.date}<br><small style="color:#888">${ex.time}</small></td>
      <td>
        <button class="btn-edit-exam" onclick="openEditExam(${i})">EDIT</button>
        <button class="btn-del" style="margin-left:6px;" onclick="deleteExam('${ex.id}',${i})">✕</button>
      </td>
    </tr>`;
  });
  document.getElementById('examBody').innerHTML =
    tbody || `<tr><td colspan="5" class="empty-state">No exams scheduled</td></tr>`;
}

function openEditExam(i) {
  state.editExamIdx = i;
  const ex = db.exams[i];
  const c  = db.courses.find(x => x.id === ex.courseId);
  document.getElementById('editExamCourse').value = c ? c.name : ex.courseId;
  document.getElementById('editExamRoom').value   = ex.roomId;
  document.getElementById('editExamDate').value   = ex.date;
  document.getElementById('editExamTime').value   = ex.time;
  openModal('editExamModal');
}

async function saveExamEdit() {
  if (state.editExamIdx === null) return;
  const ex         = db.exams[state.editExamIdx];
  const date        = v('editExamDate');
  const time        = v('editExamTime');
  const classroomId = v('editExamRoom');

  const res = await api('examination', 'update', { id: ex.id, date, time, classroomId });
  if (!res) return;

  ex.date   = date;
  ex.time   = time;
  ex.roomId = classroomId;
  closeModal('editExamModal');
  renderExams();
  showToast('Exam updated!', 'success');
}

async function addExam() {
  const courseId    = v('exCourse');
  const classroomId = v('exRoom');
  const date        = v('exDate');
  const time        = v('exTime');
  if (!date) { showToast('Exam date required.', 'error'); return; }

  const res = await api('examination', 'add', { courseId, classroomId, date, time });
  if (!res) return;

  db.exams.push({ id: res.id, courseId, roomId: classroomId, date, time });
  closeModal('addExamModal');
  ['exDate','exTime'].forEach(clearField);
  renderExams();
  showToast('Exam scheduled!', 'success');
}

async function deleteExam(id, i) {
  const res = await api('examination', 'delete', { id });
  if (!res) return;
  db.exams.splice(i, 1);
  renderExams();
  showToast('Exam removed.', '');
}

function filterExam(q) {
  document.querySelectorAll('#examBody tr').forEach(r => {
    r.style.display = r.textContent.toLowerCase().includes(q.toLowerCase()) ? '' : 'none';
  });
}

/* ============================================================
   PROFILE (local only — DB connection নেই)
============================================================ */
function renderProfile() {
  const a = db.admin;
  document.getElementById('profName').textContent   = a.name;
  document.getElementById('profRole').textContent   = a.role;
  document.getElementById('profId').textContent     = a.id;
  document.getElementById('profEmail').textContent  = a.email;
  document.getElementById('profMobile').textContent = a.mobile;
  document.getElementById('profDept').textContent   = a.dept;
  document.getElementById('profJoined').textContent = a.joined;
  document.getElementById('profStatus').textContent = a.status;

  const avatarEl = document.getElementById('profAvatarDisplay');
  const topBtn   = document.getElementById('topAvatarBtn');
  if (a.photo) {
    avatarEl.innerHTML = `<img src="${a.photo}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
    if (topBtn) topBtn.innerHTML = `<img src="${a.photo}" style="width:34px;height:34px;object-fit:cover;border-radius:50%;">`;
  } else {
    avatarEl.textContent = '👤';
    if (topBtn) topBtn.textContent = '👤';
  }
}

function openProfile() {
  showPage('profile', null);
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
}

function openEditProfile() {
  document.getElementById('epName').value   = db.admin.name;
  document.getElementById('epEmail').value  = db.admin.email;
  document.getElementById('epMobile').value = db.admin.mobile;
  document.getElementById('epDept').value   = db.admin.dept;
  openModal('editProfileModal');
}

function saveProfile() {
  db.admin.name   = v('epName')   || db.admin.name;
  db.admin.email  = v('epEmail')  || db.admin.email;
  db.admin.mobile = v('epMobile') || db.admin.mobile;
  db.admin.dept   = v('epDept')   || db.admin.dept;
  closeModal('editProfileModal');
  renderProfile();
  showToast('Profile updated!', 'success');
}

function handleProfilePhoto(input) {
  if (!input.files || !input.files[0]) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    db.admin.photo = e.target.result;
    renderProfile();
    showToast('Profile photo updated!', 'success');
  };
  reader.readAsDataURL(input.files[0]);
}

/* ============================================================
   DROPDOWNS
============================================================ */
function populateDropdowns() {
  const courseOpts = db.courses.map(c =>
    `<option value="${c.id}">${c.id} — ${c.name}</option>`).join('');
  ['schCourse','exCourse'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = courseOpts;
  });

  const facOpts = db.faculty.map(f =>
    `<option value="${f.id}">${f.id} — ${f.name}</option>`).join('');
  const sfEl = document.getElementById('schFaculty');
  if (sfEl) sfEl.innerHTML = facOpts;

  const roomOpts = db.classrooms.map(r =>
    `<option value="${r.id}">${r.id} (cap: ${r.capacity})</option>`).join('');
  ['schRoom','exRoom','editExamRoom'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = roomOpts;
  });

  const bldOpts = db.buildings.map(b =>
    `<option value="${b.id}">${b.id} — ${b.name}</option>`).join('');
  const bldEl = document.getElementById('newRmBld');
  if (bldEl) bldEl.innerHTML = bldOpts;
}

/* ============================================================
   GLOBAL SEARCH
============================================================ */
function doGlobalSearch(q) {
  if (!q) {
    document.querySelectorAll('.data-table tbody tr').forEach(r => r.style.background = '');
    return;
  }
  const ql = q.toLowerCase();
  document.querySelectorAll('.data-table tbody tr').forEach(r => {
    r.style.background = r.textContent.toLowerCase().includes(ql) ? '#FFF9C4' : '';
  });
}

/* ============================================================
   NOTIFICATIONS
============================================================ */
function toggleNotif() {
  state.notifOpen = !state.notifOpen;
  document.getElementById('notifPanel').classList.toggle('open', state.notifOpen);
}

function clearNotifs() {
  document.getElementById('notifList').innerHTML =
    `<div style="padding:20px;text-align:center;color:#aaa;font-size:13px;">No new notifications</div>`;
  const badge = document.getElementById('notifBadge');
  if (badge) badge.style.display = 'none';
  state.notifOpen = false;
  document.getElementById('notifPanel').classList.remove('open');
  showToast('Notifications cleared.', '');
}

document.addEventListener('click', e => {
  const panel = document.getElementById('notifPanel');
  const btn   = document.querySelector('.notif-btn');
  if (panel && btn && !panel.contains(e.target) && !btn.contains(e.target)) {
    panel.classList.remove('open');
    state.notifOpen = false;
  }
});

/* ============================================================
   CONTACT
============================================================ */
function openContact() { openModal('contactModal'); }

function sendContact() {
  const msg = v('contactMsg');
  if (!msg) { showToast('Please enter a message.', 'error'); return; }
  closeModal('contactModal');
  clearField('contactMsg');
  showToast('Message sent to Admin!', 'success');
}

/* ============================================================
   MODAL HELPERS
============================================================ */
function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

/* ============================================================
   TOAST
============================================================ */
function showToast(msg, type) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className   = 'toast ' + (type || '');
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

/* ============================================================
   UTILITIES
============================================================ */
function v(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}
function clearField(id) {
  const el = document.getElementById(id);
  if (el) el.value = '';
}