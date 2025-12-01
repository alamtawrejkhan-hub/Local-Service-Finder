// ========= SERVICES + CONTACT FORM =========
const services = [
  { name: 'Plumber',    icon: '🚿', description: 'Water pipe repairs',                 link: 'plumber.html' },
  { name: 'Electrician',icon: '⚡', description: 'Wiring & installations',             link: 'electrician.html' },
  { name: 'Home Tutor', icon: '📚', description: 'Private tutoring classes',           link: 'hometutor.html' },
  { name: 'Carpenter',  icon: '🔨', description: 'Furniture making & repairs',         link: 'carpenter.html' },
  { name: 'Cleaning',   icon: '🧹', description: 'Home cleaning & small maintenance',  link: 'cleaning.html' },
  { name: 'Painter',    icon: '🎨', description: 'House painting & wall care',         link: 'painter.html' }
];

function loadServices() {
  const container = document.getElementById('servicesContainer');
  if (container) {
    container.innerHTML = '';
    services.forEach(service => {
      const card = `
        <div class="card" onclick="goToService('${service.link}', '${service.name}')">
          <h2>${service.icon} ${service.name}</h2>
          <p>${service.description}</p>
          <button class="btn">View Details</button>
        </div>
      `;
      container.innerHTML += card;
    });
  }
}

function goToService(link, name) {
  console.log('Opening service page:', name, link);
  window.location.href = link;
}

document.addEventListener('DOMContentLoaded', () => {
  loadServices();

  // Contact form -> save feedback to Firestore
  const form = document.getElementById('contactForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name    = document.getElementById('name').value.trim();
    const phone   = document.getElementById('phone').value.trim();
    const service = document.getElementById('service').value;
    const message = document.getElementById('message').value.trim();

    if (phone.length < 10) {
      alert('Please enter a valid 10-digit phone number.');
      return;
    }

    try {
      await db.collection('feedback').add({
        name,
        phone,
        service,
        message,
        createdAt: new Date()
      });

      alert('Thank you! Your message has been submitted.');
      form.reset();
    } catch (err) {
      console.error(err);
      alert('Enter valid details.');
    }
  });
});


// ========= USER AUTH =========

// USER REGISTER (role = "user")  + mobile number
async function realUserRegister() {
  const name  = document.getElementById('userRegName').value.trim();
  const phone = document.getElementById('userRegPhone').value.trim();
  const email = document.getElementById('userRegEmail').value.trim();
  const pass  = document.getElementById('userRegPassword').value.trim();

  if (!name || !email || pass.length < 6 || phone.length < 10) {
    alert('Please fill all fields. Password min 6 chars and phone min 10 digits.');
    return;
  }

  try {
    const cred = await firebase.auth().createUserWithEmailAndPassword(email, pass);
    await cred.user.updateProfile({ displayName: name });

    await db.collection('users').doc(cred.user.uid).set({
      name,
      email,
      phone,
      role: 'user',
      createdAt: new Date()
    });

    alert('Registration successful! Now login with your email and password.');
    window.location.href = 'user-login.html';
  } catch (err) {
    alert('Enter valid details.');
  }
}

// USER LOGIN (sirf role = "user")
async function realUserLogin() {
  const email = document.getElementById('userLoginEmail').value.trim();
  const pass  = document.getElementById('userLoginPassword').value.trim();

  if (!email || !pass) {
    alert('Enter valid details.');
    return;
  }

  try {
    const cred = await firebase.auth().signInWithEmailAndPassword(email, pass);
    const uid  = cred.user.uid;

    const doc = await db.collection('users').doc(uid).get();
    if (!doc.exists || doc.data().role !== 'user') {
      await firebase.auth().signOut();
      alert('This account is not a normal user account.');
      return;
    }

    alert('Login successful!');
    window.location.href = 'dashboard.html';
  } catch (err) {
    alert('Enter valid details.');
  }
}


// ========= SERVICE PROVIDER AUTH =========

// PROVIDER REGISTER (role = "provider")
async function realProviderRegister() {
  const name        = document.getElementById('provName').value.trim();
  const email       = document.getElementById('provEmail').value.trim();
  const pass        = document.getElementById('provPassword').value.trim();
  const serviceType = document.getElementById('provService').value;
  const city        = document.getElementById('provCity').value.trim();
  const phone       = document.getElementById('provPhone').value.trim();

  if (!name || !email || pass.length < 6) {
    alert('Please fill name, email and a password of at least 6 characters.');
    return;
  }

  try {
    const cred = await firebase.auth().createUserWithEmailAndPassword(email, pass);
    const uid  = cred.user.uid;

    await db.collection('providers').doc(uid).set({
      name,
      email,
      serviceType,
      city,
      phone,
      role: 'provider',
      createdAt: new Date()
    });

    alert('Provider registered successfully!');
  } catch (err) {
    alert('Enter valid details.');
  }
}

// PROVIDER LOGIN (sirf role = "provider")
async function realProviderLogin() {
  const email = document.getElementById('provLoginEmail').value.trim();
  const pass  = document.getElementById('provLoginPassword').value.trim();

  if (!email || !pass) {
    alert('Enter valid details.');
    return;
  }

  try {
    const cred = await firebase.auth().signInWithEmailAndPassword(email, pass);
    const uid  = cred.user.uid;

    const doc = await db.collection('providers').doc(uid).get();

    if (!doc.exists) {
      await firebase.auth().signOut();
      alert('Provider details not found.');
      return;
    }

    if (doc.data().role !== 'provider') {
      await firebase.auth().signOut();
      alert('This account is not a service provider account.');
      return;
    }

    alert('Provider login successful!');
    window.location.href = 'provider-dashboard.html';
  } catch (err) {
    alert('Enter valid details.');
  }
}


// ========= SHOW PROVIDERS ON SERVICE PAGES =========
async function loadProvidersFor(serviceType) {
  const list = document.getElementById('providersList');
  if (!list) return;

  const cityInput = document.getElementById('cityFilter');
  const city = cityInput ? cityInput.value.trim().toLowerCase() : '';

  try {
    let query = db.collection('providers').where('serviceType', '==', serviceType);
    const snap = await query.get();

    list.innerHTML = '';

    snap.forEach(doc => {
      const data = doc.data();

      // city filter (optional)
      if (city && data.city && data.city.toLowerCase() !== city) return;

      const card = `
        <div class="card">
          <h3>${data.name}</h3>
          <p>City: ${data.city || 'N/A'}</p>
          <p>Phone: ${data.phone || 'N/A'}</p>
          <p>Service: ${data.serviceType}</p>
          <button class="btn" type="button"
            onclick="bookProvider('${doc.id}', '${data.name}', '${data.serviceType}')">
            Book Now
          </button>
        </div>
      `;
      list.innerHTML += card;
    });

    if (!list.innerHTML) {
      list.innerHTML = '<p>No providers found for this service.</p>';
    }
  } catch (err) {
    alert('Could not load providers.');
    console.error(err);
  }
}


// ========= BOOKING =========
async function bookProvider(providerId, providerName, serviceType) {
  const user = firebase.auth().currentUser;
  if (!user) {
    alert('Please login as user to book.');
    return;
  }

  const userName = prompt(`Your name for booking with ${providerName}?`);
  if (!userName) {
    alert('Enter valid details.');
    return;
  }

  const userPhone = prompt('Your contact number?');
  if (!userPhone || userPhone.trim().length < 10) {
    alert('Enter valid details.');
    return;
  }

  try {
    await db.collection('bookings').add({
      userId: user.uid,
      userName,
      userPhone,
      providerId,
      providerName,
      serviceType,
      createdAt: new Date(),
      status: 'pending'
    });
    alert('Booking requested successfully!');
  } catch (err) {
    alert('Enter valid details.');
    console.error(err);
  }
}
