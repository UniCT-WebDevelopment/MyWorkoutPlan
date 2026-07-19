const inputs = document.querySelectorAll(".input-field");
const toggle_btn = document.querySelectorAll(".toggle");
const main = document.querySelector("main");
const bullets = document.querySelectorAll(".bullets span");
const images = document.querySelectorAll(".image");

const params = new URLSearchParams(window.location.search);
const ruolo = params.get('ruolo');


var index = 0;
function automaticMoveSlider() {
  index++;
  if (index > 3)
    index = 1;

  let currentImage = document.querySelector(`.img-${index}`);
  images.forEach((img) => img.classList.remove("show"));
  currentImage.classList.add("show");

  const textSlider = document.querySelector(".text-group");
  textSlider.style.transform = `translateY(${-(index - 1) * 2.2}rem)`;

  bullets.forEach((bull) => bull.classList.remove("active"));
  bullets[index - 1].classList.add("active");
  setTimeout(automaticMoveSlider, 4500);
}

console.log(bullets);


if (ruolo === "coach" || ruolo === "cliente") {
  main.classList.add("sign-up-mode")
  document.querySelector('select').value = ruolo;
}


inputs.forEach((inp) => {
  inp.addEventListener("focus", () => {
    inp.classList.add("active");
  });
  inp.addEventListener("blur", () => {
    if (inp.value != "") return;
    inp.classList.remove("active");
  });
});

toggle_btn.forEach((btn) => {
  btn.addEventListener("click", () => {
    main.classList.toggle("sign-up-mode");
  });
});

function moveSlider() {
  index = this.dataset.value;

  let currentImage = document.querySelector(`.img-${index}`);
  images.forEach((img) => img.classList.remove("show"));
  currentImage.classList.add("show");

  const textSlider = document.querySelector(".text-group");
  textSlider.style.transform = `translateY(${-(index - 1) * 2.2}rem)`;

  bullets.forEach((bull) => bull.classList.remove("active"));
  this.classList.add("active");
}

bullets.forEach((bullet) => {
  bullet.addEventListener("click", moveSlider);
});

automaticMoveSlider();



document.addEventListener('DOMContentLoaded', () => {
  // Seleziona i form
  const loginForm = document.querySelector('.sign-in-form');
  const registerForm = document.querySelector('.sign-up-form');


  // Funzione per inviare i dati del form
  async function sendFormData(url, form) {
    const formData = new FormData(form); // Crea un oggetto FormData con i dati del form
    const data = Object.fromEntries(formData.entries()); // Converte FormData in oggetto JavaScript

    // Converti "cliente" → "user" per compatibilità backend
    if (data.role === 'cliente') {
      data.role = 'user';
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json', // Invia come JSON
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        // Successo: reindirizza all'app
        window.location.href = '/app.html';
      } else {
        // Errore dal server
        const error = await response.json();
        if (!data.role) {
          document.querySelector(".sign-in-form .error").textContent = error.error;
        } else {
          document.querySelector(".sign-up-form .error").textContent = error.error;
        }
      }
    } catch (err) {
      console.error('Errore durante la richiesta:', err);
      alert('Errore di rete. Riprova più tardi.');
    }
  }

  // Gestisci il submit del form di login
  loginForm.addEventListener('submit', (event) => {
    event.preventDefault(); // Evita il comportamento di default del form
    sendFormData('/api/auth/login', loginForm);
  });

  // Gestisci il submit del form di registrazione
  registerForm.addEventListener('submit', (event) => {
    event.preventDefault(); // Evita il comportamento di default del form
    sendFormData('/api/auth/register', registerForm);
  });
});
