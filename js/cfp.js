// I-AIR 2027 · Call for Proposals page
// Form flow follows "I-AIR 2027_Proposal Submission Form Structure for website team":
// 1 Applicant details · 2 Track selection · 3 Proposal details · 4 Uploads · 5 Declaration
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Where submissions go ----------
     Leave empty for the demo (nothing is sent).
     Set to the backend URL to POST the form as multipart/form-data
     (all fields + the uploaded PDF). The backend should reply with JSON
     {"application_id":"IAIR27-A-0001"}; that ID is then shown to the applicant. */
  var ENDPOINT = '';
  var DEADLINE = new Date('2026-12-31T23:59:59+05:30');
  var MAX_PDF_MB = 10;
  var DRAFT_KEY = 'iair27_cfp_draft_v1';

  /* ---------- header menu ---------- */
  var mn = $('#menu'), nv = $('#nav');
  mn.addEventListener('click', function () {
    var o = nv.classList.toggle('open');
    mn.setAttribute('aria-expanded', o);
    mn.textContent = o ? '✕' : '☰';
  });
  nv.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') { nv.classList.remove('open'); mn.textContent = '☰'; }
  });
  var cur = $('.tabs a.on');
  if (cur) { var bar = cur.parentNode; bar.scrollLeft = cur.offsetLeft - (bar.clientWidth - cur.offsetWidth) / 2; }

  /* ---------- sticky sub-menu: position under header + tabs, highlight current section ---------- */
  var hdr = $('header'), tabs = $('#tabs') || { offsetHeight: 0 }, jb = $('#jumpBar'), jump = $('#jump');
  function layout() {
    var top = hdr.offsetHeight + tabs.offsetHeight;
    document.documentElement.style.setProperty('--subTop', top + 'px');
    document.documentElement.style.setProperty('--jumpH', jb.offsetHeight + 'px');
  }
  layout(); window.addEventListener('resize', layout);
  var links = $$('a', jump), targets = links.map(function (a) { return $(a.getAttribute('href')); });
  var lastOn = null;
  function spy() {
    var line = hdr.offsetHeight + tabs.offsetHeight + jb.offsetHeight + 40, on = null;
    targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= line) on = i; });
    // the form sits inside "How to apply": once the form is reached it wins
    if (on !== lastOn) {
      links.forEach(function (a, i) { a.classList.toggle('on', i === on); if (i === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (on !== null) { var a = links[on]; jump.scrollTo({ left: a.offsetLeft - (jump.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' }); }
      lastOn = on;
    }
  }
  var spyT; window.addEventListener('scroll', function () { if (!spyT) spyT = requestAnimationFrame(function () { spyT = null; spy(); }); }, { passive: true });
  spy();

  /* ---------- deadline countdown ---------- */
  function tick() {
    var d = DEADLINE - Date.now();
    if (d <= 0) {
      $('#dl').innerHTML = '<div class="dl-l"><small>Submissions</small><b>Closed on 31 December 2026</b></div>';
      $('#pf').hidden = true; $('#closed').hidden = false;
      var c = $('#startForm'); if (c) c.hidden = true;
      return false;
    }
    $('#cdd').textContent = Math.floor(d / 864e5);
    $('#cdh').textContent = Math.floor(d / 36e5) % 24;
    $('#cdm').textContent = Math.floor(d / 6e4) % 60;
    return true;
  }
  if (tick()) setInterval(tick, 30000);

  /* ---------- form setup ---------- */
  var form = $('#pf');
  var step = 1, LAST = 5;
  var STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Outside India'];
  var THEMES = ['AI for Manufacturing (MET)', 'Defence & Aerospace', 'Medtech & Healthcare', 'Agriculture & Digitech', 'Mobility'];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function opts(list, first) { return '<option value="">' + first + '</option>' + list.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join(''); }
  $$('.stateSel', form).forEach(function (s) { s.innerHTML = opts(STATES, 'Select state / UT'); });
  $$('.themeSel', form).forEach(function (s) { s.innerHTML = opts(THEMES, 'Select focus theme'); });
  var yrs = []; for (var y = new Date().getFullYear(); y >= 1990; y--) yrs.push(String(y));
  $('#yearSel').innerHTML = opts(yrs, 'Select year');

  function F(name) { return form.elements[name]; }
  function val(name) {
    var el = F(name);
    if (!el) return '';
    if (typeof RadioNodeList !== 'undefined' && el instanceof RadioNodeList) return el.value;
    return el.type === 'checkbox' ? el.checked : el.value;
  }
  function track() { return val('track'); }

  /* ---------- conditional sections ---------- */
  function applyTrack() {
    var t = track();
    $$('.ta', form).forEach(function (e) { e.hidden = t !== 'A'; });
    $$('.tb2', form).forEach(function (e) { e.hidden = t !== 'B'; });
  }
  function applyTeam() {
    $('#teamBox').hidden = val('a_participation') !== 'Team';
    $('#mentorBox').hidden = !$('#hasMentor').checked;
    teamCount();
  }

  /* eligibility: category x track */
  var BLOCK_A = 'Faculty members / academicians and industry professionals can take part in Track A only as mentors, not as independent applicants. Ask the student team to submit the proposal and add you as their mentor.';
  function eligibility() {
    var t = track(), c = $('#cat').value, role = val('applicant_role'), m = '', soft = '';
    $('#roleBox').hidden = !(t === 'A' && c === 'Faculty Members / Academicians');
    if (t === 'A') {
      if (c === 'Industry Professionals') m = BLOCK_A;
      else if (c === 'Faculty Members / Academicians' && role === 'Faculty / Academician') m = BLOCK_A;
      else if (c === 'Start-ups') soft = 'Start-ups usually apply under Track B. Track A is for ideas from students and researchers.';
    } else if (t === 'B' && c && c !== 'Start-ups') {
      soft = 'Track B applications are made on behalf of an eligible start-up incorporated in India. Please make sure you are applying for such a start-up.';
    }
    $('#eligMsg').hidden = !m; $('#eligMsg').textContent = m;
    $('#softMsg').hidden = !soft; $('#softMsg').textContent = soft;
    return !m;
  }

  /* ---------- Track A team: up to 3 student/researcher members + 1 mentor = 4 ---------- */
  function shown(id) { return !$('#' + id).hidden; }
  function teamCount() {
    var team = val('a_participation') === 'Team';
    var n = 1 + (team ? (shown('mem2') ? 1 : 0) + (shown('mem3') ? 1 : 0) : 0) + ($('#hasMentor').checked ? 1 : 0);
    $('#teamCount').textContent = n + ' of 4 members' + ($('#hasMentor').checked ? ' (incl. mentor)' : '');
    $('#addMem').hidden = shown('mem2') && shown('mem3');
    $('#meSum').textContent = (val('applicant_name') || 'You') + ' (applicant from Section 1)';
  }
  $('#addMem').addEventListener('click', function () {
    var id = !shown('mem2') ? 'mem2' : 'mem3';
    $('#' + id).hidden = false; teamCount(); saveDraft();
    $('#' + id + ' input').focus();
    check($('#teamErr'));
  });
  $('#addRep').addEventListener('click', function () {
    $('#rep2').hidden = false; $('#addRep').hidden = true; saveDraft();
    $('#rep2 input').focus();
  });
  function clearBox(box) {
    $$('input,select', box).forEach(function (i) { if (i.type === 'checkbox') i.checked = false; else i.value = ''; });
    $$('.bad', box).forEach(function (l) { l.classList.remove('bad'); var er = l.querySelector('.err'); if (er) er.textContent = ''; });
  }
  form.addEventListener('click', function (e) {
    var rm = e.target.dataset && e.target.dataset.rm;
    if (!rm) return;
    if (rm === 'mem2' && shown('mem3')) {          // keep members in order: move 3 up into 2
      ['name', 'email', 'mobile', 'institution', 'role'].forEach(function (k) { F('m2_' + k).value = F('m3_' + k).value; });
      rm = 'mem3';
    }
    clearBox($('#' + rm));
    $('#' + rm).hidden = true;
    if (rm === 'rep2') $('#addRep').hidden = false;
    teamCount(); saveDraft();
  });

  /* copy helpers (Track B) */
  function revalidate(box) { $$('[data-v].bad', box).forEach(check); }
  $('#copyFounder').addEventListener('click', function () {
    F('b_founder_name').value = val('applicant_name');
    F('b_founder_designation').value = val('applicant_designation');
    F('b_founder_email').value = val('applicant_email');
    F('b_founder_mobile').value = val('applicant_cc') === '+91' ? val('applicant_mobile') : '';
    revalidate($('#founderBox')); saveDraft();
  });
  $('[data-copyrep="1"]').addEventListener('click', function () {
    ['name', 'designation', 'email', 'mobile'].forEach(function (k) { F('rep1_' + k).value = val('b_founder_' + k); });
    F('rep1_is_founder').checked = true;
    revalidate($('#rep1')); check(form.querySelector('[data-v=founderRep]')); saveDraft();
  });

  /* "Apply under Track A/B" buttons preselect the track */
  $$('[data-pick]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = form.querySelector('input[name=track][value=' + b.dataset.pick + ']');
      r.checked = true; changed('track'); saveDraft();
    });
  });

  function changed(n) {
    if (n === 'track' || n === 'category' || n === 'applicant_role') { applyTrack(); eligibility(); }
    if (n === 'a_participation' || n === 'a_has_mentor') applyTeam();
  }
  form.addEventListener('change', function (e) {
    changed(e.target.name);
    if (e.target.type === 'file') fileLabel(e.target);
    if (/_is_founder$/.test(e.target.name)) check(form.querySelector('[data-v=founderRep]'));
    var l = e.target.closest('.bad'); if (l && e.target.type !== 'file') check(l);
    saveDraft();
  });
  form.addEventListener('input', function (e) {
    if (e.target.type === 'tel') e.target.value = e.target.value.replace(/\D/g, '');
    if (e.target.name === 'applicant_cc') e.target.value = '+' + e.target.value.replace(/\D/g, '').slice(0, 4);
    var l = e.target.closest('.bad');
    if (l) check(l);
    saveDraft();
  });

  /* ---------- file inputs ---------- */
  function fileLabel(inp) {
    var dz = inp.nextElementSibling, f = inp.files[0];
    if (!dz.dataset.orig) dz.dataset.orig = dz.innerHTML;
    inp.parentNode.classList.toggle('has', !!f);
    dz.innerHTML = f ? '✅ <b>' + esc(f.name) + '</b><small>' + (f.size / 1048576).toFixed(2) + ' MB · click to replace</small>' : dz.dataset.orig;
    check(inp.closest('.fl'));
  }
  $$('.drop', form).forEach(function (d) {
    ['dragenter', 'dragover'].forEach(function (ev) { d.addEventListener(ev, function () { d.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { d.addEventListener(ev, function () { d.classList.remove('over'); }); });
  });

  /* ---------- validation ---------- */
  var reEmail = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/, reMob = /^[6-9]\d{9}$/;
  function isUrl(v) { try { var u = new URL(v.trim()); return /^https?:$/.test(u.protocol) && u.hostname.indexOf('.') > 0; } catch (e) { return false; } }
  function field(l) { return l.querySelector('input,select,textarea'); }
  var RULES = {
    req: function (l) { return field(l).value.trim() ? '' : (l.dataset.m || 'This field is required'); },
    radio: function (l) { return val(l.dataset.n) ? '' : (l.dataset.m || 'Please choose an option'); },
    name: function (l) { return field(l).value.trim().length > 1 ? '' : 'Please enter the full name'; },
    email: function (l) { return reEmail.test(field(l).value.trim()) ? '' : 'Enter a valid email, e.g. you@example.com'; },
    mobile: function (l) { return reMob.test(field(l).value) ? '' : 'Enter a valid 10-digit mobile number'; },
    phone: function () {
      var cc = val('applicant_cc'), n = val('applicant_mobile');
      if (!/^\+\d{1,4}$/.test(cc)) return 'Enter the country code, e.g. +91';
      if (cc === '+91') return reMob.test(n) ? '' : 'Enter a valid 10-digit mobile number';
      return /^\d{6,14}$/.test(n) ? '' : 'Enter a valid mobile number';
    },
    url: function (l) { return isUrl(field(l).value) ? '' : 'Enter a valid link starting with https://'; },
    urlopt: function (l) { var v = field(l).value.trim(); return !v || isUrl(v) ? '' : 'Enter a valid link starting with https://'; },
    links: function (l) {
      var bad = field(l).value.split(/\s+/).filter(function (x) { return x && !isUrl(x); });
      return bad.length ? 'Not a valid link: ' + bad[0].slice(0, 60) : '';
    },
    pdf: function (l) {
      var f = field(l).files[0];
      if (!f) return 'Please upload a PDF';
      if (!/\.pdf$/i.test(f.name)) return 'Only PDF files are accepted';
      return f.size > MAX_PDF_MB * 1048576 ? 'File is larger than ' + MAX_PDF_MB + ' MB' : '';
    },
    check: function (l) { return field(l).checked ? '' : (l.dataset.m || 'Required'); },
    team: function () {
      if (val('a_participation') !== 'Team') return '';
      return shown('mem2') ? '' : 'A team needs at least one more student / researcher member. Add a member, or choose “Individual”.';
    },
    founderRep: function () {
      var f = F('rep1_is_founder').checked || (shown('rep2') && F('rep2_is_founder').checked);
      return f ? '' : 'At least one presenting representative must be a founder. Tick “This representative is a founder”.';
    }
  };
  function check(l) {
    if (!l || !l.dataset.v) return true;
    var m = RULES[l.dataset.v](l);
    l.classList.toggle('bad', !!m);
    var e = l.querySelector(':scope > .err'); if (e) e.textContent = m;
    var f = field(l); if (f && l.dataset.v !== 'team' && l.dataset.v !== 'founderRep') f.setAttribute('aria-invalid', !!m);
    return !m;
  }
  form.addEventListener('focusout', function (e) {
    var l = e.target.closest('[data-v]');
    if (!l || l.classList.contains('grp') || e.target.type === 'checkbox' || e.target.type === 'file') return;
    if (l.dataset.v === 'phone' && l.contains(e.relatedTarget)) return;   // moving between code and number
    check(l);
  });
  function validStep(n, quiet) {
    var fs = $('fieldset[data-s="' + n + '"]', form), first = null;
    $$('[data-v]', fs).forEach(function (l) {
      if (l.closest('[hidden]')) return;
      if (!check(l) && !first) first = l;
    });
    if (n === 2 && !eligibility() && !first) first = $('#eligMsg');
    if (first && !quiet) {
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var f = field(first); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 300);
    }
    return !first;
  }

  /* ---------- step navigation ---------- */
  function go(n) {
    step = n;
    $$('fieldset.st', form).forEach(function (f) { f.hidden = +f.dataset.s !== n; });
    $$('#prog li').forEach(function (li, i) { li.classList.toggle('on', i + 1 === n); li.classList.toggle('ok', i + 1 < n); });
    $('#back').hidden = n === 1;
    $('#next').hidden = n === LAST;
    $('#submit').hidden = n !== LAST;
    if (n === 3) teamCount();
    if (n === LAST) review();
    $('#prog').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#next').addEventListener('click', function () { if (validStep(step)) go(step + 1); });
  $('#back').addEventListener('click', function () { go(step - 1); });

  /* ---------- review ---------- */
  function row(k, v) { return v ? '<div class="row"><span>' + k + '</span><span>' + esc(v) + '</span></div>' : ''; }
  function block(title, s, body) { return '<div class="rb"><h5>' + title + '<button type="button" data-go="' + s + '">Edit</button></h5>' + body + '</div>'; }
  function fname(n) { var f = F(n) && F(n).files[0]; return f ? f.name : ''; }
  function person(p) { return [val(p + '_name'), val(p + '_designation') || val(p + '_role'), val(p + '_organisation') || val(p + '_institution')].filter(Boolean).join(' · '); }
  function review() {
    var t = track(), h = '';
    h += block('Applicant', 1, row('Category', val('category')) + row('Name', val('applicant_name')) + row('Email', val('applicant_email')) +
      row('Mobile', val('applicant_cc') + ' ' + val('applicant_mobile')) + row('Organisation', val('applicant_org')) +
      row('Designation', val('applicant_designation')) + row('City / State', val('applicant_city') + ', ' + val('applicant_state')));
    h += block('Track', 2, row('Track', t === 'A' ? 'Track A · Ideation Poster Presentation' : 'Track B · Start-up Portfolio Presentation') + ($('#roleBox').hidden ? '' : row('Role', val('applicant_role'))));
    if (t === 'A') {
      var p = row('Title', val('a_title')) + row('Focus theme', val('a_theme')) + row('Participation', val('a_participation'));
      if (val('a_participation') === 'Team') {
        if (shown('mem2')) p += row('Member 2', person('m2'));
        if (shown('mem3')) p += row('Member 3', person('m3'));
      }
      if ($('#hasMentor').checked) p += row('Mentor', person('mentor'));
      p += row('Team size', $('#teamCount').textContent);
      h += block('Proposal', 3, p);
      var nl = val('a_supporting_links').split(/\s+/).filter(Boolean).length;
      h += block('Uploads', 4, row('Abstract', fname('a_abstract')) + row('Video', val('a_video_link')) + (nl ? row('Links', nl + ' supporting link(s)') : ''));
    } else {
      var s = row('Start-up', val('b_startup_name')) + row('Incorporated', val('b_year') + ' · ' + val('b_incorporation')) + row('DPIIT', val('b_dpiit')) + row('Website', val('b_website')) +
        row('Founder', person('b_founder')) + row('Rep. 1', person('rep1') + (F('rep1_is_founder').checked ? ' (founder)' : ''));
      if (shown('rep2')) s += row('Rep. 2', person('rep2') + (F('rep2_is_founder').checked ? ' (founder)' : ''));
      s += row('Product', val('b_product')) + row('Focus theme', val('b_theme'));
      h += block('Proposal', 3, s);
      h += block('Uploads', 4, row('Pitch deck', fname('b_pitch_deck')) + row('Demo video', val('b_video_link')));
    }
    $('#rev').innerHTML = h;
  }
  $('#rev').addEventListener('click', function (e) { var s = e.target.dataset.go; if (s) go(+s); });

  /* ---------- save draft on this device (uploaded files cannot be saved) ---------- */
  var saveT, VIS = ['mem2', 'mem3', 'rep2'];
  function store() { try { return window.localStorage; } catch (e) { return null; } }
  function saveDraft() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      var ls = store(); if (!ls) return;
      var d = { _vis: VIS.filter(shown) };
      $$('input,select,textarea', form).forEach(function (i) {
        if (!i.name || i.type === 'file') return;
        if (i.type === 'radio') { if (i.checked) d[i.name] = i.value; }
        else if (i.type === 'checkbox') { if (i.checked) d[i.name] = true; }
        else if (i.value) d[i.name] = i.value;
      });
      try { ls.setItem(DRAFT_KEY, JSON.stringify(d)); $('#saved').textContent = '✓ Draft saved on this device'; } catch (e) { /* storage blocked */ }
    }, 500);
  }
  function loadDraft() {
    var ls = store(), d;
    try { d = ls && JSON.parse(ls.getItem(DRAFT_KEY) || 'null'); } catch (e) { d = null; }
    if (!d) return;
    (d._vis || []).forEach(function (id) { if ($('#' + id)) $('#' + id).hidden = false; });
    if ((d._vis || []).indexOf('rep2') > -1) $('#addRep').hidden = true;
    $$('input,select,textarea', form).forEach(function (i) {
      if (!i.name || i.type === 'file' || !(i.name in d)) return;
      if (i.type === 'radio') i.checked = i.value === d[i.name];
      else if (i.type === 'checkbox') i.checked = !!d[i.name];
      else i.value = d[i.name];
    });
    applyTrack(); eligibility(); applyTeam();
    if ($('#draftMsg')) $('#draftMsg').hidden = false;
  }
  function clearDraft() { var ls = store(); try { if (ls) ls.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ } }
  if ($('#clearDraft')) $('#clearDraft').addEventListener('click', function () {
    clearDraft(); form.reset();
    VIS.forEach(function (id) { $('#' + id).hidden = true; });
    $('#addRep').hidden = false;
    $$('.drop input', form).forEach(function (i) { if (i.nextElementSibling.dataset.orig) fileLabel(i); });
    $$('.bad', form).forEach(function (l) { l.classList.remove('bad'); var er = l.querySelector('.err'); if (er) er.textContent = ''; });
    if ($('#draftMsg')) $('#draftMsg').hidden = true; $('#saved').textContent = '';
    applyTrack(); eligibility(); applyTeam(); go(1);
  });

  /* ---------- submit ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    for (var s = 1; s <= LAST; s++) {
      if (!validStep(s, true)) { go(s); setTimeout(function () { validStep(step); }, 50); return; }
    }
    var t = track();
    var fd = new FormData(form);
    // send only what applies: drop the other track's fields and closed optional blocks
    $$('.ta [name], .tb2 [name], #teamBox [name], #mentorBox [name], #rep2 [name], #roleBox [name]', form).forEach(function (i) {
      var hiddenBlock = i.closest('.ta[hidden], .tb2[hidden], #teamBox[hidden], #mentorBox[hidden], #rep2[hidden], #mem2[hidden], #mem3[hidden], #roleBox[hidden]');
      if (hiddenBlock) fd.delete(i.name);
    });
    fd.append('team_size', t === 'A' ? $('#teamCount').textContent : '');
    fd.append('submitted_at', new Date().toISOString());
    var btn = $('#submit');
    btn.disabled = true; btn.textContent = 'Submitting…';

    function success(appId, demo) {
      clearDraft();
      var nm = esc(val('applicant_name').trim().split(' ')[0]), em = esc(val('applicant_email'));
      form.innerHTML = '<div class="ok-card"><div class="big-ok">🎉</div><h3>Thank you, ' + nm + '! Your proposal has been submitted.</h3>' +
        '<div class="ref">Application ID: ' + esc(appId) + '</div>' +
        '<p>' + (t === 'A' ? 'Track A · Ideation Poster Presentation' : 'Track B · Start-up Portfolio Presentation') + '. An acknowledgement with your application ID and a summary of your submission will be sent to <b>' + em + '</b>. The shortlist will be announced on 11 January 2027 (tentative). Please quote your application ID in all correspondence.</p>' +
        (demo ? '<p class="note" style="margin-top:12px">(Demo: the form is not connected to a server yet, so nothing was sent and this ID is only a sample.)</p>' : '') + '</div>';
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (!ENDPOINT) {
      var demoId = 'IAIR27-' + t + '-' + Math.floor(1000 + Math.random() * 9000);
      setTimeout(function () { success(demoId, true); }, 600);
      return;
    }
    fetch(ENDPOINT, { method: 'POST', body: fd })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json().catch(function () { return {}; }); })
      .then(function (j) { success(j.application_id || '(sent by email)', false); })
      .catch(function () {
        btn.disabled = false; btn.textContent = 'SUBMIT PROPOSAL';
        var p = $('#pdone'); p.hidden = false;
        p.textContent = 'Sorry, the submission could not be sent. Please check your connection and try again, or write to cfp.query_i-air2027@namtech.ac.';
      });
  });

  /* hide the mobile sticky bar while the form section is on screen */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { $('#sticky').classList.toggle('hide', en[0].isIntersecting); }, { rootMargin: '0px 0px -30% 0px' }).observe($('#apply'));
  }

  applyTrack(); applyTeam(); loadDraft();
})();
