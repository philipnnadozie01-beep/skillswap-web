import { auth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, db, doc, setDoc, collection, addDoc, serverTimestamp } from "./firebase-config.js";

document.addEventListener("DOMContentLoaded", () => {
  const tabs = document.querySelectorAll(".auth-tab");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");
  const resetForm = document.getElementById("reset-form");

  function mostrarVista(vista) {
    loginForm.style.display = vista === "login" ? "flex" : "none";
    registerForm.style.display = vista === "register" ? "flex" : "none";
    resetForm.style.display = vista === "reset" ? "flex" : "none";
    tabs.forEach((t) => {
      t.classList.toggle("active", t.getAttribute("data-tab") === vista);
    });
  }

  function mostrarBienvenida(nombre, creditos) {
    const overlay = document.createElement("div");
    overlay.className = "cx-welcome";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "welcome-title");
    overlay.innerHTML =
      '<div class="cx-welcome-card">' +
        '<div class="cx-confetti" aria-hidden="true"></div>' +
        '<p class="cx-welcome-kicker">¡Cuenta creada!</p>' +
        '<h2 id="welcome-title">Te damos la bienvenida, <span class="cx-welcome-name"></span></h2>' +
        '<div class="cx-coin" aria-live="polite"><span class="cx-coin-num">0</span><small>créditos de bienvenida</small></div>' +
        '<p class="cx-welcome-sub">Son <strong>1 hora</strong> para aprender lo que necesites. Ya puedes empezar.</p>' +
        '<ol class="cx-steps">' +
          '<li><span>1</span><div><strong>Completa tu perfil</strong><small>Foto, bio y habilidades: así la gente confía en ti.</small></div></li>' +
          '<li><span>2</span><div><strong>Explora habilidades</strong><small>Mira qué ofrecen otras personas y qué puedes aprender.</small></div></li>' +
          '<li><span>3</span><div><strong>Escribe y queda</strong><small>Habla con alguien por el chat y registra la sesión cuando la hagáis.</small></div></li>' +
        '</ol>' +
        '<a class="cx-welcome-btn" href="editar-perfil.html">Completar mi perfil</a>' +
        '<a class="cx-welcome-link" href="explorar.html">Prefiero explorar primero</a>' +
      '</div>';
    overlay.querySelector(".cx-welcome-name").textContent = nombre;
    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";

    // confeti sencillo (CSS), colores de la marca
    const caja = overlay.querySelector(".cx-confetti");
    const colores = ["#3498db", "#8fd3ff", "#ffffff", "#f5a623"];
    for (let i = 0; i < 26; i++) {
      const p = document.createElement("i");
      p.style.left = Math.random() * 100 + "%";
      p.style.background = colores[i % colores.length];
      p.style.animationDelay = (Math.random() * 0.8).toFixed(2) + "s";
      p.style.animationDuration = (2.2 + Math.random() * 1.8).toFixed(2) + "s";
      p.style.transform = "rotate(" + Math.floor(Math.random() * 360) + "deg)";
      caja.appendChild(p);
    }

    // contador animado 0 -> creditos
    const num = overlay.querySelector(".cx-coin-num");
    const inicio = performance.now();
    const duracion = 1100;
    function paso(t) {
      const p = Math.min((t - inicio) / duracion, 1);
      num.textContent = Math.round((1 - Math.pow(1 - p, 3)) * creditos);
      if (p < 1) requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);

    requestAnimationFrame(() => overlay.classList.add("cx-welcome-in"));
    const boton = overlay.querySelector(".cx-welcome-btn");
    if (boton) boton.focus({ preventScroll: true });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      mostrarVista(tab.getAttribute("data-tab"));
    });
  });

  document.getElementById("forgot-link").addEventListener("click", (evento) => {
    evento.preventDefault();
    document.getElementById("reset-email").value = document.getElementById("login-email").value;
    document.getElementById("reset-msg").textContent = "";
    mostrarVista("reset");
  });

  document.getElementById("back-to-login").addEventListener("click", (evento) => {
    evento.preventDefault();
    mostrarVista("login");
  });

  resetForm.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const email = document.getElementById("reset-email").value.trim();
    const mensaje = document.getElementById("reset-msg");
    const boton = document.getElementById("reset-btn");
    mensaje.style.color = "";
    mensaje.textContent = "";
    boton.disabled = true;

    try {
      await sendPasswordResetEmail(auth, email);
      mensaje.style.color = "#27ae60";
      mensaje.textContent = "Si ese email tiene una cuenta en Skillswap, te hemos enviado un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.";
    } catch (error) {
      if (error.code === "auth/invalid-email") {
        mensaje.textContent = "Escribe un email válido.";
      } else if (error.code === "auth/too-many-requests") {
        mensaje.textContent = "Demasiados intentos. Espera unos minutos y vuelve a probar.";
      } else {
        mensaje.textContent = "No se pudo enviar el enlace. Inténtalo de nuevo.";
      }
      console.error(error);
    }

    boton.disabled = false;
  });

  loginForm.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    const errorBox = document.getElementById("login-error");
    errorBox.textContent = "";

    signInWithEmailAndPassword(auth, email, password)
      .then(() => {
        window.location.href = "perfil.html";
      })
      .catch((error) => {
        if (error.code === "auth/too-many-requests") {
          errorBox.textContent = "Demasiados intentos. Espera unos minutos y vuelve a probar.";
        } else if (error.code === "auth/network-request-failed") {
          errorBox.textContent = "No hay conexión. Revisa tu internet e inténtalo de nuevo.";
        } else {
          errorBox.textContent = "Email o contraseña incorrectos.";
        }
        console.error(error);
      });
  });

  registerForm.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const nombre = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;
    const errorBox = document.getElementById("register-error");
    errorBox.textContent = "";

    if (nombre.length < 2) {
      errorBox.textContent = "Escribe tu nombre (mínimo 2 letras).";
      return;
    }

    const CREDITOS_BIENVENIDA = 10;
    let cuentaCreada = false;

    createUserWithEmailAndPassword(auth, email, password)
      .then((resultado) => {
        cuentaCreada = true;
        const usuario = resultado.user;
        return setDoc(doc(db, "perfiles", usuario.uid), {
          nombre: nombre,
          bio: "",
          habilidadesOfrezco: [],
          habilidadesBusco: [],
          creditos: CREDITOS_BIENVENIDA,
          creado: new Date().toISOString()
        }).then(() => {
          return addDoc(collection(db, "transacciones"), {
            usuarioId: usuario.uid,
            tipo: "bienvenida",
            cantidad: CREDITOS_BIENVENIDA,
            descripcion: "Créditos de bienvenida al registrarte",
            fecha: serverTimestamp()
          });
        });
      })
      .then(() => {
        mostrarBienvenida(nombre, CREDITOS_BIENVENIDA);
      })
      .catch((error) => {
        if (cuentaCreada) {
          errorBox.textContent = "Tu cuenta se ha creado, pero no pudimos guardar tu perfil. Pulsa «Iniciar sesión», entra con tu email y, si ves algún problema, escríbenos desde «Enviar comentarios».";
        } else if (error.code === "auth/email-already-in-use") {
          errorBox.textContent = "Ese email ya está registrado.";
        } else if (error.code === "auth/invalid-email") {
          errorBox.textContent = "Escribe un email válido.";
        } else if (error.code === "auth/weak-password") {
          errorBox.textContent = "La contraseña debe tener al menos 6 caracteres.";
        } else if (error.code === "auth/network-request-failed") {
          errorBox.textContent = "No hay conexión. Revisa tu internet e inténtalo de nuevo.";
        } else if (error.code === "auth/too-many-requests") {
          errorBox.textContent = "Demasiados intentos. Espera unos minutos y vuelve a probar.";
        } else {
          errorBox.textContent = "Error al crear la cuenta. Inténtalo de nuevo.";
        }
        console.error(error);
      });
  });
});