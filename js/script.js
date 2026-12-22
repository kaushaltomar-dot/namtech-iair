// JavaScript Document


var $ = function (i) {
    return document.getElementById(i)
  },
  mn = $('menu'),
  nv = $('nav'),
  T = ['about', 'programme', 'experiences', 'attend', 'namtech', 'exhibit', 'register'];
mn.addEventListener('click', function () {
  var o = nv.classList.toggle('open');
  mn.setAttribute('aria-expanded', o);
  mn.textContent = o ? '✕' : '☰'
});
nv.addEventListener('click', function (e) {
  if (e.target.tagName == 'A') {
    nv.classList.remove('open');
    mn.setAttribute('aria-expanded', false);
    mn.textContent = '☰'
  }
});

function tick() {
  var d = new Date('2027-02-05T09:00:00+05:30') - Date.now();
  if (d < 0) d = 0;
  $('cdd').textContent = Math.floor(d / 864e5);
  $('cdh').textContent = Math.floor(d / 36e5) % 24;
  $('cdm').textContent = Math.floor(d / 6e4) % 60
}
tick();
setInterval(tick, 30000);

function show(t, scroll) {
  if (T.indexOf(t) < 0) t = 'about';
  T.forEach(function (x) {
    $('p-' + x).classList.toggle('on', x === t)
  });
  document.querySelectorAll('.tabs button').forEach(function (b) {
    var on = b.dataset.t === t;
    b.setAttribute('aria-selected', on);
    if (on) {
      var bar = b.parentNode;
      bar.scrollLeft = b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2
    }
  });
  $('sticky').classList.toggle('hide', t === 'register');
  // the tab bar is optional: without it, scroll to the opened section
  if (scroll) ($('tabs') || $('p-' + t)).scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  })
}
document.querySelectorAll('.tabs button').forEach(function (b) {
  b.addEventListener('click', function () {
    location.hash = b.dataset.t
  })
});
window.addEventListener('hashchange', function () {
  show(location.hash.slice(1), true)
});
// clicking a link to the tab that is already open should still scroll to it
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href^="#"]');
  if (a && a.getAttribute('href') === location.hash && T.indexOf(location.hash.slice(1)) > -1) {
    e.preventDefault();
    show(location.hash.slice(1), true)
  }
});
show(location.hash.slice(1), T.indexOf(location.hash.slice(1)) > -1);
var cart = {},
  passes = [].slice.call(document.querySelectorAll('.pass')); // every pass needs its own unique id

function fmt(n) {
  return '₹' + n.toLocaleString('en-IN')
}

function total() {
  return Object.keys(cart).reduce(function (a, k) {
    return a + cart[k].p
  }, 0)
}

function draw() {
  var ks = Object.keys(cart),
    h = '';
  ks.forEach(function (k) {
    h += '<div class="it"><span>' + cart[k].n + '</span><span>' + fmt(cart[k].p) + ' <button class="rm" type="button" data-k="' + k + '">Remove</button></span></div>'
  });
  $('cart').innerHTML = ks.length ? h + '<div class="tot"><span>Total</span><span>' + fmt(total()) + '</span></div>' : '<span style="color:var(--muted)">Cart is empty. Add a pass above.</span>';
  $('pay').textContent = ks.length ? '🔒 Proceed to Pay ' + fmt(total()) + ' →' : '🔒 Proceed to Pay →';
  passes.forEach(function (el) {
    var on = !!cart[el.id];
    el.classList.toggle('sel', on);
    var b = el.querySelector('button');
    b.textContent = on ? '✓ Added · Remove' : 'Add to Cart';
    b.classList.toggle('o', !on)
  });
}
passes.forEach(function (el) {
  var k = el.id;
  el.querySelector('button').addEventListener('click', function () {
    if (cart[k]) delete cart[k];
    else cart[k] = {
      n: el.dataset.n,
      p: +el.dataset.p
    };
    draw()
  })
});
$('cart').addEventListener('click', function (e) {
  var k = e.target.dataset && e.target.dataset.k;
  if (k) {
    delete cart[k];
    draw()
  }
});
draw();

function V(R, pre) {
  function chk(id) {
    var f = $(id),
      ok = R[id][0](f.value),
      l = f.parentNode;
    l.classList.toggle('bad', !ok);
    l.querySelector('.err').textContent = ok ? '' : R[id][1];
    f.setAttribute('aria-invalid', !ok);
    return ok
  }
  Object.keys(R).forEach(function (id) {
    $(id).addEventListener('blur', function () {
      chk(id)
    });
    $(id).addEventListener('input', function () {
      if ($(id).parentNode.classList.contains('bad')) chk(id)
    })
  });
  return function () {
    var first = null;
    Object.keys(R).forEach(function (id) {
      if (!chk(id) && !first) first = $(id)
    });
    if (first) first.focus();
    return !first
  }
}
var em = [function (v) {
    return /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v.trim())
  }, 'Enter a valid email, e.g. you@example.com'],
  mb = [function (v) {
    return /^[6-9]\d{9}$/.test(v)
  }, 'Enter a valid 10-digit mobile number'],
  nm = function (m) {
    return [function (v) {
      return v.trim().length > 1
    }, m]
  },
  sel = function (m) {
    return [function (v) {
      return !!v
    }, m]
  };
var vReg = V({
  fn: nm('Please enter your first name'),
  ln: [function (v) {
    return v.trim().length > 0
  }, 'Please enter your last name'],
  em: em,
  mb: mb,
  co: nm('Please enter your college or institution'),
  ql: nm('Please enter your qualification'),
  ct: nm('Please enter your city'),
  pr: nm('Please enter your profession')
});
var vEx = V({
  xc: nm('Please enter company name'),
  xn: nm('Please enter contact person'),
  xe: em,
  xm: mb,
  xs: sel('Please select an option')
});
['mb', 'xm'].forEach(function (i) {
  $(i).addEventListener('input', function () {
    this.value = this.value.replace(/\D/g, '')
  })
});
$('pay').addEventListener('click', function () {
  if (!Object.keys(cart).length) {
    $('done').hidden = false;
    $('done').textContent = 'Please add at least one pass to your cart.';
    return
  }
  if (!vReg()) return;
  var d = new Date(),
    no = 'IAIR27-' + d.getFullYear().toString().slice(2) + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + Math.floor(1000 + Math.random() * 9000);
  var r = '<div class="rcpt"><h4>🧾 Receipt (demo)</h4><div class="row"><span>Receipt no.</span><b>' + no + '</b></div><div class="row"><span>Date</span><span>' + d.toLocaleDateString('en-IN') + '</span></div><div class="row"><span>Name</span><span>' + ($('fn').value.trim() + ' ' + $('ln').value.trim()).replace(/</g, '&lt;') + '</span></div>';
  Object.keys(cart).forEach(function (k) {
    r += '<div class="row"><span>' + cart[k].n + '</span><span>' + fmt(cart[k].p) + '</span></div>'
  });
  r += '<div class="row" style="border-top:1px solid var(--line);margin-top:4px;padding-top:6px"><b>Total</b><b>' + fmt(total()) + '</b></div></div>';
  $('rcpt').innerHTML = r;
  $('done').hidden = false;
  $('done').textContent = '✔ Details verified. (Demo: the real payment page opens here once the gateway is connected, and the receipt is then emailed to you.)';
});
$('xsub').addEventListener('click', function () {
  if (!vEx()) return;
  $('xdone').hidden = false;
  $('xdone').textContent = '✔ Thank you, ' + $('xn').value.trim().split(' ')[0] + '! (Demo: this enquiry will be sent to the organisers once the form is connected.)'
});
