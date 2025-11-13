/* scripts.js - shared for both pages */
const API_BASE = './api'; // when hosted, this is the path to the JSON files

/* Utility */
function el(selector, root=document){ return root.querySelector(selector) }
function showToast(message, isError=false){
  const t = document.getElementById('toast');
  t.textContent = message;
  t.classList.toggle('err', !!isError);
  t.style.display = 'block';
  setTimeout(()=> t.style.display = 'none', 4500);
}

/* Fetch and render university overview (called from page-specific inline script) */
async function loadUniversityData(universityId){
  try{
    const res = await fetch(`${API_BASE}/universities.json`);
    const data = await res.json();
    const uni = data.universities.find(u=>u.id === universityId);
    if(!uni) throw new Error('University not found');
    // render elements (page must have these placeholders)
    const overview = el('#overview'); if(overview) overview.textContent = uni.overview;
    const coursesEl = el('#courses'); if(coursesEl){
      coursesEl.innerHTML = '';
      uni.courses.forEach(c=>{
        const li = document.createElement('li'); li.textContent = `${c.name}`; coursesEl.appendChild(li);
      });
    }
    const placementsEl = el('#placements'); if(placementsEl){
      placementsEl.innerHTML = `<div><strong>Average package:</strong> ${uni.placements.avgPackage}</div>
        <div><strong>Top recruiters:</strong> ${uni.placements.topRecruiters.join(', ')}</div>`;
    }
    const facilitiesEl = el('#facilities'); if(facilitiesEl){
      facilitiesEl.innerHTML = uni.facilities.map(f=>`<li>${f}</li>`).join('');
    }
  }catch(err){
    console.error('loadUniversityData', err);
  }
}

/* Modal: fetch fee json and show */
async function openFeesModal(universityId){
  const backdrop = document.getElementById('modal-backdrop');
  const modalTitle = el('.modal-title');
  const list = el('.fees-list');
  modalTitle.textContent = 'Course-wise fee ranges';
  list.innerHTML = 'Loading...';
  backdrop.style.display = 'flex';
  try{
    const res = await fetch(`${API_BASE}/${universityId}-fees.json`);
    if(!res.ok) throw new Error('Failed to load fees');
    const json = await res.json();
    if(!json.fees || !json.fees.length) list.innerHTML = '<div class="small">No fee data available</div>';
    else{
      list.innerHTML = json.fees.map(f => `<div style="padding:8px 0;border-bottom:1px dashed #eef">${f.course} — <strong>${f.range}</strong></div>`).join('');
    }
  }catch(err){
    list.innerHTML = `<div class="small">Could not fetch fees.</div>`;
  }
}

/* Close modal */
function closeModal(){
  const backdrop = document.getElementById('modal-backdrop');
  backdrop.style.display = 'none';
}

/* Form handling */
function validatePhone(phone){
  return /^\d{10}$/.test(phone);
}

/* You MUST replace this with your own Pipedream endpoint (see instructions) */
const PIPEDREAM_ENDPOINT = 'https://eoem31k2dvdowrr.m.pipedream.net'; // <-- replace before submitting

async function submitLead(formEl){
  const formData = new FormData(formEl);
  const payload = Object.fromEntries(formData.entries()); // keys: name,email,phone,state,course,intake,consent
  // validation
  if(!payload.name || !payload.email || !payload.phone || !payload.state || !payload.course || !payload.intake){
    showToast('Please fill all required fields', true); return;
  }
  if(!validatePhone(payload.phone.trim())){
    showToast('Enter a valid 10-digit phone number', true); return;
  }
  if(!payload.consent){
    showToast('Please accept the consent checkbox', true); return;
  }

  // Show loading state on submit button
  const btn = formEl.querySelector('button[type="submit"]');
  const old = btn.textContent; btn.disabled = true; btn.textContent = 'Submitting...';

  // Add metadata
  payload.submittedAt = new Date().toISOString();
  payload.source = location.hostname + location.pathname;

  try{
    const resp = await fetch(PIPEDREAM_ENDPOINT, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(payload)
    });
    if(!resp.ok) throw new Error('Submission failed');
    showToast('Lead submitted successfully — we will reach out soon!');
    formEl.reset();
  }catch(err){
    console.error(err);
    showToast('There was an error submitting the form. Try again.', true);
  }finally{
    btn.disabled = false; btn.textContent = old;
  }
}

/* Attach modal close via backdrop click & Esc */
document.addEventListener('click', function(e){
  if(e.target.id === 'modal-backdrop' || e.target.classList.contains('modal-close')) closeModal();
});
document.addEventListener('keydown', e => { if(e.key === 'Escape') closeModal(); });
