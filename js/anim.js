/* Animations du site — diaporama du héros, apparitions au défilement,
   barre de navigation et compteurs chiffrés.
   Tout est optionnel : si ce script ne se charge pas, le site reste
   entièrement lisible et navigable. */

(function () {
  'use strict';

  var mouvementReduit = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- 1. Barre de navigation : elle se densifie une fois qu'on défile --- */

  var entete = document.querySelector('header');
  if (entete) {
    var majEntete = function () {
      entete.classList.toggle('detachee', window.scrollY > 12);
    };
    majEntete();
    window.addEventListener('scroll', majEntete, { passive: true });
  }

  /* --- 1bis. Menu mobile : le bouton hamburger déplie/replie la nav --- */

  var boutonMenu = document.getElementById('menu-toggle');
  var navPrincipale = document.getElementById('nav-principal');

  if (boutonMenu && navPrincipale) {
    var fermerMenu = function () {
      navPrincipale.classList.remove('ouvert');
      boutonMenu.setAttribute('aria-expanded', 'false');
    };

    boutonMenu.addEventListener('click', function () {
      var ouvert = navPrincipale.classList.toggle('ouvert');
      boutonMenu.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
    });

    // Un lien choisi referme le menu, sinon il reste ouvert par-dessus
    // la page suivante le temps qu'elle s'affiche.
    Array.prototype.forEach.call(navPrincipale.querySelectorAll('a'), function (lien) {
      lien.addEventListener('click', fermerMenu);
    });

    document.addEventListener('click', function (e) {
      if (!navPrincipale.classList.contains('ouvert')) return;
      if (navPrincipale.contains(e.target) || boutonMenu.contains(e.target)) return;
      fermerMenu();
    });

    // Repasser en grand écran (rotation, redimensionnement) ne doit pas
    // laisser le menu ouvert caché derrière la barre redevenue horizontale.
    window.addEventListener('resize', function () {
      if (window.innerWidth > 860) fermerMenu();
    });

    // Échap referme le menu et rend la main au bouton qui l'a ouvert.
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!navPrincipale.classList.contains('ouvert')) return;
      fermerMenu();
      boutonMenu.focus();
    });
  }

  /* --- 1ter. Sous-menus de navigation (<details>) ---
     Un seul sous-menu ouvert à la fois, et un clic en dehors ou une
     touche Échap le referme — <details> ne le fait pas tout seul. */

  var sousMenus = document.querySelectorAll('.nav-dropdown');
  if (sousMenus.length) {
    Array.prototype.forEach.call(sousMenus, function (menu) {
      menu.addEventListener('toggle', function () {
        if (!menu.open) return;
        Array.prototype.forEach.call(sousMenus, function (autre) {
          if (autre !== menu) autre.open = false;
        });
      });
    });
    document.addEventListener('click', function (e) {
      Array.prototype.forEach.call(sousMenus, function (menu) {
        if (menu.open && !menu.contains(e.target)) menu.open = false;
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      Array.prototype.forEach.call(sousMenus, function (menu) {
        menu.open = false;
      });
    });
  }

  /* --- 3. Compteurs chiffrés ---
     Le nombre final reste écrit dans le HTML : si le script échoue ou si
     l'utilisateur a demandé moins d'animations, la page affiche la bonne
     valeur, pas un zéro. */

  function compter(el) {
    if (el.dataset.compte) return;      // une seule fois
    var cible = parseFloat(el.getAttribute('data-compteur'));
    if (isNaN(cible)) return;
    el.dataset.compte = '1';

    var suffixe = el.getAttribute('data-suffixe') || '';
    var duree = 1100;
    var depart = null;

    function pas(horodatage) {
      if (depart === null) depart = horodatage;
      var avancement = Math.min((horodatage - depart) / duree, 1);
      // Décélération : le chiffre ralentit en approchant de sa valeur.
      var douceur = 1 - Math.pow(1 - avancement, 3);
      el.textContent = Math.round(cible * douceur) + suffixe;
      if (avancement < 1) requestAnimationFrame(pas);
    }

    requestAnimationFrame(pas);
  }

  function compterDans(racine) {
    if (racine.hasAttribute('data-compteur')) compter(racine);
    Array.prototype.forEach.call(
      racine.querySelectorAll('[data-compteur]'), compter);
  }

  /* --- 4. Avis Google ---
     Les avis vivent dans avis.json, à la racine du site, pour qu'ils
     puissent être mis à jour sans toucher au HTML. Tant que le fichier
     est vide ou illisible, la section reste masquée. */

  var sectionAvis = document.getElementById('avis');
  var preuveHero = document.querySelector('.hero-preuve');

  if ((sectionAvis || preuveHero) && window.fetch) {
    fetch('avis.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (donnees) {
        if (!donnees || !donnees.avis || !donnees.avis.length) return;
        if (sectionAvis) afficherAvis(donnees);
        if (preuveHero) afficherPreuveHero(donnees);
      })
      .catch(function () { /* sections laissées masquées */ });
  }

  /* Preuve courte sous les actions du héros : la même note Google que
     le bandeau d'avis, jamais figée en dur, absente tant qu'elle n'est
     pas arrivée. */
  function afficherPreuveHero(donnees) {
    if (!donnees.note_moyenne) return;
    var note = Math.max(0, Math.min(5, Math.round(Number(donnees.note_moyenne))));
    var moyenne = Number(donnees.note_moyenne).toFixed(1).replace('.', ',');
    var etoiles = preuveHero.querySelector('.hero-preuve-etoiles');
    var texte = preuveHero.querySelector('.hero-preuve-texte');
    var lien = preuveHero.querySelector('.hero-preuve-lien');
    if (etoiles) etoiles.textContent = '★★★★★'.slice(0, note) + '☆☆☆☆☆'.slice(0, 5 - note);
    if (texte) {
      texte.textContent = moyenne + ' sur Google' +
        (donnees.nombre_avis ? ' (' + donnees.nombre_avis + ' avis)' : '');
    }
    if (lien && donnees.lien_google) lien.href = donnees.lien_google;
    preuveHero.classList.add('visible');
  }

  function afficherAvis(donnees) {
    var piste = sectionAvis.querySelector('.avis-piste');

    donnees.avis.forEach(function (avis) {
      var carte = document.createElement('article');
      carte.className = 'avis-carte';

      var tete = document.createElement('div');
      tete.className = 'avis-tete';

      var pastille = document.createElement('div');
      pastille.className = 'avis-pastille';
      pastille.textContent = (avis.auteur || '?').trim().charAt(0).toUpperCase();

      var qui = document.createElement('div');
      qui.className = 'avis-qui';
      var nom = document.createElement('div');
      nom.className = 'avis-nom';
      nom.textContent = avis.auteur || '';
      var date = document.createElement('div');
      date.className = 'avis-date';
      date.textContent = avis.date || '';
      qui.appendChild(nom);
      qui.appendChild(date);

      tete.appendChild(pastille);
      tete.appendChild(qui);

      var note = Math.max(0, Math.min(5, parseInt(avis.note, 10) || 0));
      var etoiles = document.createElement('div');
      etoiles.className = 'avis-etoiles';
      etoiles.textContent = '★★★★★'.slice(0, note) + '☆☆☆☆☆'.slice(0, 5 - note);
      etoiles.setAttribute('aria-label', note + ' étoiles sur 5');

      var texte = document.createElement('p');
      texte.className = 'avis-texte';
      // textContent, jamais innerHTML : le contenu est recopié depuis
      // Google, il n'a pas à pouvoir injecter du balisage.
      texte.textContent = avis.texte || '';

      carte.appendChild(tete);
      carte.appendChild(etoiles);
      carte.appendChild(texte);
      piste.appendChild(carte);
    });

    // Note moyenne et volume : c'est ce qui donne du poids aux avis.
    if (donnees.note_moyenne) {
      var resume = sectionAvis.querySelector('.avis-resume');
      var moyenne = Number(donnees.note_moyenne).toFixed(1).replace('.', ',');
      resume.textContent = moyenne + ' sur 5'
        + (donnees.nombre_avis ? ' · ' + donnees.nombre_avis + ' avis Google' : ' sur Google');
      resume.hidden = false;
    }

    if (donnees.lien_google) {
      var lien = sectionAvis.querySelector('.avis-lien');
      lien.href = donnees.lien_google;
      lien.hidden = false;
    }

    sectionAvis.hidden = false;   // avant toute mesure : masqué, tout vaut zéro

    /* Le bandeau défile tout seul d'un avis à l'autre et revient au début
       une fois le dernier passé : c'est le seul moyen de voir toute la
       série sans avoir à cliquer douze fois. Comme pour les chantiers, la
       rotation se suspend au survol et s'arrête définitivement dès que la
       personne prend la main — rien ne doit bouger pendant qu'elle lit. */
    var fleches = sectionAvis.querySelector('.avis-fleches');
    var points = fleches.querySelector('.avis-points');
    var cartes = piste.querySelectorAll('.avis-carte');
    var courant = 0;
    var minuterie = null;

    Array.prototype.forEach.call(cartes, function (carte, i) {
      var nom = carte.querySelector('.avis-nom');
      var point = document.createElement('button');
      point.type = 'button';
      point.setAttribute('role', 'tab');
      point.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      point.setAttribute('aria-label', 'Avis de ' + (nom ? nom.textContent.trim() : (i + 1)));
      point.addEventListener('click', function () { arreterAvis(); allerAvis(i); });
      points.appendChild(point);
    });

    function allerAvis(i) {
      courant = (i + cartes.length) % cartes.length;
      piste.scrollTo({ left: cartes[courant].offsetLeft - piste.offsetLeft,
                       behavior: mouvementReduit ? 'auto' : 'smooth' });
      majPointsAvis();
    }

    /* Sur un large écran, trois avis tiennent côte à côte : la piste
       cesse de défiler alors qu'il reste des cartes à droite, et le
       dernier index atteignable n'est pas le dernier avis. On boucle
       donc sur la fin réelle du défilement, pas sur un numéro de carte. */
    function auBoutAvis() {
      return piste.scrollLeft >= piste.scrollWidth - piste.clientWidth - 4;
    }

    function suivantAvis() {
      if (auBoutAvis()) allerAvis(0); else allerAvis(courant + 1);
    }

    function majPointsAvis() {
      Array.prototype.forEach.call(points.children, function (b, i) {
        b.setAttribute('aria-selected', i === courant ? 'true' : 'false');
      });
    }

    function arreterAvis() {
      if (minuterie) { window.clearInterval(minuterie); minuterie = null; majBoutonPauseAvis(); }
    }

    /* Bouton pause/reprendre explicite (WCAG 2.2.2) : indépendant de
       l'arrêt définitif déclenché par une interaction directe (flèches,
       pastilles, balayage) — ici la personne choisit elle-même. */
    var boutonPauseAvis = fleches.querySelector('.carrousel-pause');
    function majBoutonPauseAvis() {
      if (!boutonPauseAvis) return;
      var enCours = !!minuterie;
      boutonPauseAvis.textContent = enCours ? '⏸' : '▶';
      boutonPauseAvis.setAttribute('aria-pressed', enCours ? 'false' : 'true');
      boutonPauseAvis.setAttribute('aria-label',
        enCours ? 'Mettre en pause le défilement automatique' : 'Reprendre le défilement automatique');
    }
    function demarrerAvis() {
      if (minuterie || mouvementReduit || cartes.length < 2) return;
      minuterie = window.setInterval(suivantAvis, 6000);
      majBoutonPauseAvis();
    }
    if (boutonPauseAvis) {
      boutonPauseAvis.addEventListener('click', function () {
        if (minuterie) arreterAvis(); else demarrerAvis();
      });
    }

    fleches.querySelector('[data-sens="-1"]').addEventListener('click', function () {
      arreterAvis(); allerAvis(courant - 1);
    });
    fleches.querySelector('[data-sens="1"]').addEventListener('click', function () {
      arreterAvis(); suivantAvis();
    });

    // Le balayage au doigt fait foi : on recale les pastilles dessus.
    var recalageAvis = null;
    piste.addEventListener('scroll', function () {
      window.clearTimeout(recalageAvis);
      recalageAvis = window.setTimeout(function () {
        var gauche = piste.scrollLeft;
        var proche = 0;
        Array.prototype.forEach.call(cartes, function (carte, i) {
          var ecart = Math.abs(carte.offsetLeft - piste.offsetLeft - gauche);
          var ref = Math.abs(cartes[proche].offsetLeft - piste.offsetLeft - gauche);
          if (ecart < ref) proche = i;
        });
        if (proche !== courant) { courant = proche; majPointsAvis(); }
      }, 120);
    }, { passive: true });

    piste.addEventListener('pointerdown', arreterAvis, { passive: true });

    // Les flèches et les pastilles ne servent que s'il y a de quoi défiler.
    var majFleches = function () {
      fleches.hidden = cartes.length < 2 || piste.scrollWidth <= piste.clientWidth + 4;
    };
    majFleches();
    window.addEventListener('resize', majFleches, { passive: true });

    if (!mouvementReduit && cartes.length > 1) {
      minuterie = window.setInterval(suivantAvis, 6000);
      piste.addEventListener('mouseenter', arreterAvis);
      piste.addEventListener('focusin', arreterAvis);
      if (boutonPauseAvis) { boutonPauseAvis.hidden = false; majBoutonPauseAvis(); }
    }
  }

  /* --- 5. Barres d'avancement des chantiers ---
     La largeur finale est portée par data-avancement ; la barre part de
     zéro et s'y rend une fois le bloc à l'écran. */

  var barres = document.querySelectorAll('.avancement[data-avancement]');

  function remplir(bloc) {
    var pct = Math.max(0, Math.min(100, parseInt(bloc.getAttribute('data-avancement'), 10) || 0));
    var span = bloc.querySelector('.avancement-barre span');
    if (span) span.style.width = pct + '%';
  }

  /* --- 6. Mini-diaporamas des chantiers en cours (page d'accueil) ---
     Même principe que le héros, en plus simple : pas de vidéo, juste un
     fondu entre quelques photos, à son rythme propre par carte pour que
     les vignettes ne changent pas toutes en même temps. */

  var vignettes = document.querySelectorAll('.chantier-teaser-photo');

  /* Seule la photo de la fiche affichée est chargée par le document ;
     toutes les autres attendent dans data-fond. Seize photos étaient
     téléchargées pour n'en montrer qu'une. */
  function poserFond(diapo) {
    if (diapo && diapo.dataset.fond) {
      diapo.style.backgroundImage = "url('" + diapo.dataset.fond + "')";
      delete diapo.dataset.fond;
    }
  }

  Array.prototype.forEach.call(vignettes, function (boite, index) {
    var diapos = boite.querySelectorAll('.mini-diapo');
    if (diapos.length < 2 || mouvementReduit) return;

    var courante = 0;
    window.setTimeout(function () {
      window.setInterval(function () {
        var suivante = (courante + 1) % diapos.length;
        poserFond(diapos[suivante]);   // l'image arrive avant d'être montrée
        diapos[courante].classList.remove('actif');
        courante = suivante;
        diapos[courante].classList.add('actif');
      }, 3400);
    }, index * 1200);
  });

  /* --- 5bis. Visuels de projet : chargement à l'approche ---
     Le visuel de la section « réalisations » se trouve à plus de
     1 700 px sous la ligne de flottaison et se téléchargeait pourtant
     dès l'arrivée. Le dégradé déclaré en CSS tient la place tant que la
     photo n'est pas demandée, et reste visible si le script ne tourne
     pas : rien n'est jamais vide. */

  var visuelsDifferes = document.querySelectorAll('[data-differe]');

  function chargerVisuel(el) {
    var url = el.getAttribute('data-differe');
    if (!url) return;
    var fond = getComputedStyle(el).backgroundImage;
    el.style.backgroundImage = "url('" + url + "')" +
      (fond && fond !== 'none' ? ', ' + fond : '');
    el.removeAttribute('data-differe');
  }

  if (visuelsDifferes.length) {
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(visuelsDifferes, chargerVisuel);
    } else {
      var guetteur = new IntersectionObserver(function (entrees) {
        entrees.forEach(function (e) {
          if (!e.isIntersecting) return;
          chargerVisuel(e.target);
          guetteur.unobserve(e.target);
        });
      }, { rootMargin: '300px' });   // un peu avant l'écran, pour éviter le clignotement
      Array.prototype.forEach.call(visuelsDifferes, function (el) { guetteur.observe(el); });
    }
  }

  /* --- 6bis. Carrousel des chantiers en cours (page d'accueil) ---
     La piste défile déjà toute seule au doigt grâce à l'accroche CSS :
     ce bloc n'ajoute que le confort, flèches, pastilles et défilement
     automatique. S'il ne s'exécute pas, la nav reste masquée et le
     balayage continue de fonctionner. */

  var piste = document.getElementById('chantiers-piste');
  var navChantiers = piste && piste.parentElement.querySelector('.chantiers-nav');

  if (piste && navChantiers) {
    var fiches = piste.querySelectorAll('.projet');

    if (fiches.length > 1) {
      var points = navChantiers.querySelector('.chantiers-points');
      var precedent = navChantiers.querySelector('[data-sens="-1"]');
      var suivant = navChantiers.querySelector('[data-sens="1"]');
      var courant = 0;
      var minuterie = null;

      Array.prototype.forEach.call(fiches, function (fiche, i) {
        var titre = fiche.querySelector('h3');
        var point = document.createElement('button');
        point.type = 'button';
        point.setAttribute('role', 'tab');
        point.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
        point.setAttribute('aria-label', titre ? titre.textContent.trim() : 'Chantier ' + (i + 1));
        point.addEventListener('click', function () { arreter(); aller(i); });
        points.appendChild(point);
      });

      var pastilles = points.children;

      /* On charge la photo de la fiche affichée et celle de la suivante :
         la rotation ne doit pas faire apparaître un bloc vide le temps du
         téléchargement. */
      function preparerFiche(i) {
        if (i < 0 || i >= fiches.length) return;
        var premiere = fiches[i].querySelector('.mini-diapo');
        if (premiere) poserFond(premiere);
      }

      function aller(i) {
        courant = Math.max(0, Math.min(fiches.length - 1, i));
        preparerFiche(courant);
        preparerFiche(courant + 1);
        // scrollIntoView ferait aussi défiler la page verticalement :
        // on ne touche qu'au décalage horizontal de la piste.
        piste.scrollTo({ left: fiches[courant].offsetLeft - piste.offsetLeft,
                         behavior: mouvementReduit ? 'auto' : 'smooth' });
        majNav();
      }

      function majNav() {
        Array.prototype.forEach.call(pastilles, function (b, i) {
          b.setAttribute('aria-selected', i === courant ? 'true' : 'false');
        });
        precedent.disabled = courant === 0;
        suivant.disabled = courant === fiches.length - 1;
      }

      function arreter() {
        // Une fois que la personne a pris la main, la rotation ne
        // reprend pas : rien ne doit bouger pendant qu'elle lit.
        if (minuterie) { window.clearInterval(minuterie); minuterie = null; majBoutonPauseChantiers(); }
      }

      /* Bouton pause/reprendre explicite (WCAG 2.2.2), indépendant de
         l'arrêt définitif ci-dessus. */
      var boutonPauseChantiers = navChantiers.querySelector('.carrousel-pause');
      function majBoutonPauseChantiers() {
        if (!boutonPauseChantiers) return;
        var enCours = !!minuterie;
        boutonPauseChantiers.textContent = enCours ? '⏸' : '▶';
        boutonPauseChantiers.setAttribute('aria-pressed', enCours ? 'false' : 'true');
        boutonPauseChantiers.setAttribute('aria-label',
          enCours ? 'Mettre en pause le défilement automatique' : 'Reprendre le défilement automatique');
      }
      function demarrerChantiers() {
        if (minuterie || mouvementReduit) return;
        minuterie = window.setInterval(function () {
          aller(courant === fiches.length - 1 ? 0 : courant + 1);
        }, 7000);
        majBoutonPauseChantiers();
      }
      if (boutonPauseChantiers) {
        boutonPauseChantiers.addEventListener('click', function () {
          if (minuterie) arreter(); else demarrerChantiers();
        });
      }

      precedent.addEventListener('click', function () { arreter(); aller(courant - 1); });
      suivant.addEventListener('click', function () { arreter(); aller(courant + 1); });

      // Le défilement au doigt fait foi : on recale les pastilles dessus.
      var recalage = null;
      piste.addEventListener('scroll', function () {
        window.clearTimeout(recalage);
        recalage = window.setTimeout(function () {
          var milieu = piste.scrollLeft + piste.clientWidth / 2;
          var proche = 0;
          Array.prototype.forEach.call(fiches, function (fiche, i) {
            var centre = fiche.offsetLeft - piste.offsetLeft + fiche.offsetWidth / 2;
            var refCentre = fiches[proche].offsetLeft - piste.offsetLeft + fiches[proche].offsetWidth / 2;
            if (Math.abs(centre - milieu) < Math.abs(refCentre - milieu)) proche = i;
          });
          if (proche !== courant) {
          courant = proche;
          preparerFiche(courant);
          preparerFiche(courant + 1);
          majNav();
        }
        }, 120);
      }, { passive: true });

      piste.addEventListener('pointerdown', arreter, { passive: true });

      navChantiers.hidden = false;
      preparerFiche(0);
      preparerFiche(1);
      majNav();

      if (!mouvementReduit) {
        minuterie = window.setInterval(function () {
          aller(courant === fiches.length - 1 ? 0 : courant + 1);
        }, 7000);
        // On suspend pendant la lecture, sans annuler la rotation.
        piste.addEventListener('mouseenter', arreter);
        piste.addEventListener('focusin', arreter);
        if (boutonPauseChantiers) { boutonPauseChantiers.hidden = false; majBoutonPauseChantiers(); }
      }
    }
  }

  /* --- 6ter. Assistant des questions fréquentes (chat) ---
     Pas d'IA : les réponses viennent mot pour mot de faq.html, retrouvées
     par un simple rapprochement de mots-clés, jamais inventées. Absent
     des simulateurs DPE et financement, qui ancrent déjà leur propre
     interface en bas de l'écran sur mobile (voir .appel-mobile-fixe). */

  if (!/\/(dpe|financement)\.html$/.test(window.location.pathname)) {
    initChatFaq();
  }

  function initChatFaq() {
    var MOTS_VIDES = (
      'le la les un une des de du au aux et ou est es suis sommes êtes sont ' +
      'ai as a avons avez ont que qui quoi comment combien pourquoi où quand ' +
      'vous nous votre vos notre nos je tu il elle on ce cette ces mon ma mes ' +
      'ton ta tes son sa ses pour dans sur avec sans par en à ne pas se sa ' +
      'être avoir fait faire cp constructions'
    ).split(' ');

    function normaliser(texte) {
      return (texte || '')
        .toLowerCase()
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9\s]/g, ' ');
    }

    function motsCles(texte) {
      return normaliser(texte).split(/\s+/).filter(function (mot) {
        return mot.length > 2 && MOTS_VIDES.indexOf(mot) === -1;
      });
    }

    var entreesFaq = null;   // null = pas encore chargées ; [] = échec ou vide

    // faq.html est la seule source : on y lit les vraies questions et
    // réponses déjà publiées, jamais une copie qui pourrait s'en écarter.
    function chargerFaq() {
      if (entreesFaq !== null) return Promise.resolve(entreesFaq);
      return fetch('/faq.html', { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.text() : ''; })
        .then(function (html) {
          var doc = new DOMParser().parseFromString(html, 'text/html');
          var items = doc.querySelectorAll('.faq-item');
          entreesFaq = Array.prototype.map.call(items, function (item) {
            var question = item.querySelector('summary');
            var reponse = item.querySelector('p');
            return {
              question: question ? question.textContent.trim() : '',
              // Contenu pris sur notre propre page, jamais saisi par un
              // visiteur : pas le même risque que les avis Google
              // (textContent plus haut), donc les liens de la réponse
              // (ex. vers un article) restent utilisables ici.
              reponseHTML: reponse ? reponse.innerHTML.trim() : '',
              mots: motsCles((question ? question.textContent : '') + ' ' + (reponse ? reponse.textContent : '')),
            };
          }).filter(function (e) { return e.question && e.reponseHTML; });
          return entreesFaq;
        })
        .catch(function () { entreesFaq = []; return entreesFaq; });
    }

    function trouverReponse(question, entrees) {
      var motsQuestion = motsCles(question);
      if (!motsQuestion.length) return null;
      var meilleure = null;
      var meilleurScore = 0;
      entrees.forEach(function (entree) {
        var score = motsQuestion.filter(function (m) { return entree.mots.indexOf(m) !== -1; }).length;
        if (score > meilleurScore) { meilleurScore = score; meilleure = entree; }
      });
      return meilleurScore > 0 ? meilleure : null;
    }

    // --- Construction du widget, injecté sur toutes les pages (sauf DPE
    // et financement) : rien à répéter dans chaque fichier HTML. ---

    var bulle = document.createElement('button');
    bulle.type = 'button';
    bulle.className = 'chat-bulle';
    bulle.id = 'chat-bulle';
    bulle.setAttribute('aria-label', 'Poser une question');
    bulle.setAttribute('aria-expanded', 'false');
    bulle.setAttribute('aria-controls', 'chat-panneau');
    bulle.innerHTML =
      '<svg class="chat-icone-ouvrir" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M4 5h16v11H8l-4 4V5z"/>' +
      '</svg>' +
      '<svg class="chat-icone-fermer" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M6 6l12 12M18 6L6 18"/>' +
      '</svg>';

    var panneau = document.createElement('section');
    panneau.className = 'chat-panneau';
    panneau.id = 'chat-panneau';
    panneau.hidden = true;
    panneau.setAttribute('aria-label', 'Questions fréquentes');
    panneau.innerHTML =
      '<div class="chat-entete">' +
        '<strong>Une question ?</strong>' +
        '<button type="button" class="chat-fermer" aria-label="Fermer la fenêtre de questions">✕</button>' +
      '</div>' +
      '<div class="chat-corps" aria-live="polite"></div>' +
      '<form class="chat-saisie">' +
        '<input type="text" id="chat-champ" aria-label="Votre question" placeholder="Tapez votre question…" autocomplete="off">' +
        '<button type="submit" aria-label="Envoyer">➤</button>' +
      '</form>' +
      '<div class="chat-pied"><a href="/faq.html">Toutes les questions</a> · <a href="/contact.html">Nous contacter</a></div>';

    document.body.appendChild(bulle);
    document.body.appendChild(panneau);

    var corps = panneau.querySelector('.chat-corps');
    var champ = panneau.querySelector('#chat-champ');
    var premiereOuverture = true;

    function ajouterMessage(html, role) {
      var p = document.createElement('p');
      p.className = 'chat-message ' + (role === 'utilisateur' ? 'chat-utilisateur' : 'chat-assistant');
      // Le rôle « utilisateur » vient de la saisie libre : jamais injecté
      // tel quel, toujours en texte brut.
      if (role === 'utilisateur') p.textContent = html;
      else p.innerHTML = html;
      corps.appendChild(p);
      corps.scrollTop = corps.scrollHeight;
    }

    function afficherSuggestions(entrees) {
      if (!entrees.length) return;
      var boite = document.createElement('div');
      boite.className = 'chat-suggestions';
      entrees.slice(0, 4).forEach(function (entree) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = entree.question;
        b.addEventListener('click', function () { poserQuestion(entree.question); });
        boite.appendChild(b);
      });
      corps.appendChild(boite);
      corps.scrollTop = corps.scrollHeight;
    }

    function poserQuestion(texte) {
      texte = texte.trim();
      if (!texte) return;
      ajouterMessage(texte, 'utilisateur');
      chargerFaq().then(function (entrees) {
        var trouvee = trouverReponse(texte, entrees);
        if (trouvee) {
          ajouterMessage(trouvee.reponseHTML, 'assistant');
        } else {
          ajouterMessage(
            'Je n\'ai pas de réponse toute prête à cette question. ' +
            '<a href="/faq.html">Voir toutes les questions</a> ou ' +
            '<a href="/contact.html">contactez-nous directement</a>, nous vous répondrons.',
            'assistant'
          );
        }
      });
    }

    function ouvrirPanneau() {
      panneau.hidden = false;
      bulle.setAttribute('aria-expanded', 'true');
      if (premiereOuverture) {
        premiereOuverture = false;
        ajouterMessage('Bonjour ! Posez votre question, ou choisissez-en une ci-dessous.', 'assistant');
        chargerFaq().then(afficherSuggestions);
      }
      if (!mouvementReduit) champ.focus();
    }

    function fermerPanneau() {
      panneau.hidden = true;
      bulle.setAttribute('aria-expanded', 'false');
      bulle.focus();
    }

    bulle.addEventListener('click', function () {
      if (panneau.hidden) ouvrirPanneau(); else fermerPanneau();
    });
    panneau.querySelector('.chat-fermer').addEventListener('click', fermerPanneau);

    panneau.querySelector('.chat-saisie').addEventListener('submit', function (e) {
      e.preventDefault();
      poserQuestion(champ.value);
      champ.value = '';
      champ.focus();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panneau.hidden) fermerPanneau();
    });
  }

  /* --- 6quater. Visionneuse de photos ---
     Un clic sur une photo de chantier l'ouvre en grand, avec sa légende ;
     flèches, clavier ou glissement du doigt pour passer à la suivante.
     Sans <dialog> (anciens navigateurs), les photos restent simplement
     affichées dans la page, comme avant. */

  var photosAgrandissables = Array.prototype.slice.call(
    document.querySelectorAll('.photo-projet img'));

  if (photosAgrandissables.length && typeof HTMLDialogElement === 'function') {
    var visionneuse = document.createElement('dialog');
    visionneuse.className = 'visionneuse';
    visionneuse.setAttribute('aria-label', 'Photo agrandie');
    visionneuse.innerHTML =
      '<button type="button" class="visionneuse-fermer" aria-label="Fermer la photo">×</button>' +
      '<button type="button" class="visionneuse-fleche" data-sens="-1" aria-label="Photo précédente">‹</button>' +
      '<figure class="visionneuse-cadre"><img alt=""><figcaption aria-live="polite"></figcaption></figure>' +
      '<button type="button" class="visionneuse-fleche" data-sens="1" aria-label="Photo suivante">›</button>';
    document.body.appendChild(visionneuse);

    var vImage = visionneuse.querySelector('img');
    var vLegende = visionneuse.querySelector('figcaption');
    var vFleches = visionneuse.querySelectorAll('.visionneuse-fleche');
    var rangPhoto = 0;

    var legendeDe = function (img) {
      var l = img.parentElement.querySelector('figcaption');
      return l ? l.textContent.replace(/\s+/g, ' ').trim() : '';
    };

    var montrerPhoto = function (i) {
      var n = photosAgrandissables.length;
      rangPhoto = (i + n) % n;
      var source = photosAgrandissables[rangPhoto];
      var texte = legendeDe(source);
      vImage.src = source.currentSrc || source.src;
      vImage.alt = source.alt;
      vLegende.textContent = (texte ? texte + ' — ' : '') + (rangPhoto + 1) + ' / ' + n;
    };

    var fermerVisionneuse = function () { visionneuse.close(); };

    photosAgrandissables.forEach(function (img, i) {
      var bouton = document.createElement('button');
      var texte = legendeDe(img);
      bouton.type = 'button';
      bouton.className = 'photo-agrandir';
      bouton.setAttribute('aria-label', 'Agrandir la photo' + (texte ? ' : ' + texte : ''));
      bouton.addEventListener('click', function () {
        montrerPhoto(i);
        visionneuse.showModal();
        document.documentElement.style.overflow = 'hidden';
      });
      img.parentElement.appendChild(bouton);
    });

    if (photosAgrandissables.length < 2) {
      Array.prototype.forEach.call(vFleches, function (f) { f.hidden = true; });
    }

    Array.prototype.forEach.call(vFleches, function (f) {
      f.addEventListener('click', function () {
        montrerPhoto(rangPhoto + Number(f.getAttribute('data-sens')));
      });
    });

    visionneuse.querySelector('.visionneuse-fermer')
      .addEventListener('click', fermerVisionneuse);

    // Un clic à côté de la photo (sur le fond sombre) referme aussi.
    visionneuse.addEventListener('click', function (e) {
      if (e.target === visionneuse) fermerVisionneuse();
    });

    visionneuse.addEventListener('close', function () {
      document.documentElement.style.overflow = '';
      vImage.removeAttribute('src');
    });

    visionneuse.addEventListener('keydown', function (e) {
      if (photosAgrandissables.length < 2) return;
      if (e.key === 'ArrowLeft') montrerPhoto(rangPhoto - 1);
      if (e.key === 'ArrowRight') montrerPhoto(rangPhoto + 1);
    });

    // Glissement horizontal du doigt : photo suivante ou précédente.
    var departX = null;
    visionneuse.addEventListener('touchstart', function (e) {
      departX = e.touches.length === 1 ? e.touches[0].clientX : null;
    }, { passive: true });
    visionneuse.addEventListener('touchend', function (e) {
      if (departX === null || photosAgrandissables.length < 2) return;
      var ecart = e.changedTouches[0].clientX - departX;
      departX = null;
      if (Math.abs(ecart) > 48) montrerPhoto(rangPhoto + (ecart < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* --- 7. Apparitions au défilement ---
     Sans IntersectionObserver, ou en mouvement réduit, on ne pose jamais
     la classe .reveal : les contenus restent simplement visibles. */

  if (mouvementReduit || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(barres, remplir);
    return;
  }

  var candidats = document.querySelectorAll(
    'section > h2, section > .container > h2, ' +
    '.card, .projet, .chantier, .grid > *, ' +
    '.page-detail > section, .page-detail-intro, table'
  );

  // Un élément contenu dans un autre élément animé hériterait déjà de son
  // apparition : on ne garde que les blocs de plus haut niveau, sinon les
  // titres intérieurs apparaissent deux fois.
  var elements = Array.prototype.filter.call(candidats, function (el) {
    // Une fiche du carrousel est hors champ tant qu'on ne l'a pas fait
    // défiler : lui donner une apparition la laisserait transparente,
    // et elle arriverait vide au bout de la flèche.
    if (el.closest && el.closest('.chantiers-piste')) return false;
    for (var p = el.parentElement; p; p = p.parentElement) {
      if (Array.prototype.indexOf.call(candidats, p) !== -1) return false;
    }
    return true;
  });

  if (!elements.length) return;

  elements.forEach(function (el) {
    el.classList.add('reveal');

    // Cascade au sein d'une même grille, plafonnée pour que le dernier
    // élément d'une longue liste n'attende pas indéfiniment.
    var parent = el.parentElement;
    if (parent && parent.classList.contains('grid')) {
      var rang = Array.prototype.indexOf.call(parent.children, el);
      el.setAttribute('data-retard', String(Math.min(rang, 5)));
    }
  });

  var observateur = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (entree) {
      if (!entree.isIntersecting) return;
      entree.target.classList.add('vu');
      observateur.unobserve(entree.target);
      compterDans(entree.target);
      Array.prototype.forEach.call(
        entree.target.querySelectorAll('.avancement[data-avancement]'), remplir);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  elements.forEach(function (el) { observateur.observe(el); });
})();
