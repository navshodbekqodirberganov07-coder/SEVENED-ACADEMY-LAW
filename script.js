// ======================================================
// SEVENED ACADEMY LAW — MAIN JAVASCRIPT
// ======================================================

const SUPABASE_URL =
  "https://uanbykrpdefnotvzogac.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_eOi21erPMBkoq4LO_HaQDw_uNetqbNR";

if (!window.supabase) {
  alert("Supabase kutubxonasi yuklanmadi.");
  throw new Error("Supabase topilmadi.");
}

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);


// ======================================================
// GLOBAL VARIABLES
// ======================================================

let tasks = [];
let archivedTasks = [];
let guides = [];
let currentUser = null;
let currentUserIsAdmin = false;
let currentUserIsVip = false;
let selectedCategory = "Barchasi";
let editingGuideId = null;
let calendarDate = new Date();

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
let activeLanguage = "uz";
let homeText = { taskDone: "Bajarildi", taskInProgress: "Jarayonda", emptyTasks: "Hozircha vazifa yo‘q.", guides: "Qo‘llanmalar", noGuide: "Hozircha qo‘llanma qo‘shilmagan", openGuides: "Qo‘llanmalar bo‘limini ochish", allGuides: "Barcha qo‘llanmalar" };


// ======================================================
// HELPERS
// ======================================================

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showMessage(message) {
  alert(message);
}


// ======================================================
// LOGIN VA RO‘YXATDAN O‘TISH
// ======================================================

let isSignUpMode = false;

const authForm = $("#authForm");
const authMessage = $("#authMessage");
const authSwitch = $("#authSwitch");
const authTitle = $("#authTitle");
const authSubmit = $("#authSubmit");

function setAuthMessage(message) {
  authMessage.textContent = message;
}

authSwitch.addEventListener("click", () => {
  isSignUpMode = !isSignUpMode;

  authTitle.textContent = isSignUpMode
    ? "Yangi akkaunt yaratish"
    : "Xush kelibsiz!";

  authSubmit.textContent = isSignUpMode
    ? "Ro‘yxatdan o‘tish"
    : "Tizimga kirish";

  authSwitch.textContent = isSignUpMode
    ? "Akkauntingiz bormi? Tizimga kiring"
    : "Akkauntingiz yo‘qmi? Ro‘yxatdan o‘ting";

  setAuthMessage("");
});

authForm.addEventListener("submit", async event => {
  event.preventDefault();

  const email = $("#authEmail").value.trim();
  const password = $("#authPassword").value;

  if (password.length < 8) {
    setAuthMessage(
      "Parol kamida 8 ta belgidan iborat bo‘lishi kerak."
    );
    return;
  }

  authSubmit.disabled = true;
  authSubmit.textContent = "Kutib turing...";

  try {
    if (isSignUpMode) {
      const { error } = await supabaseClient.auth.signUp({
        email,
        password
      });

      if (error) throw error;

      setAuthMessage(
        "Ro‘yxatdan o‘tish yakunlandi. Emailingizni tekshiring."
      );

    } else {
      const { error } =
        await supabaseClient.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      setAuthMessage("Tizimga muvaffaqiyatli kirdingiz!");
    }

  } catch (error) {
    console.error(error);
    setAuthMessage(error.message);

  } finally {
    authSubmit.disabled = false;
    authSubmit.textContent = isSignUpMode
      ? "Ro‘yxatdan o‘tish"
      : "Tizimga kirish";
  }
});


// ======================================================
// FOYDALANUVCHI VA PROFIL
// ======================================================

function updateAuthUI(user) {
  const previousUserId = currentUser?.id || null;
  currentUser = user;
  if (previousUserId !== (user?.id || null)) examDateCloudLoadedFor = null;
  archivedTasks = readArchivedTasks();

  document.body.classList.toggle(
    "authenticated",
    Boolean(user)
  );

  const accountArea = $("#accountArea");
  if (accountArea) accountArea.innerHTML = "";

  const headerAvatar = $(".header-avatar");
  const sidebarAvatar = $(".sidebar-bottom .profile-avatar");
  const sidebarName = $(".sidebar-bottom strong");
  const sidebarCaption = $(".sidebar-bottom small");
  const displayName = profileDisplayName(user);

  if (headerAvatar) {
    headerAvatar.innerHTML = user ? profileAvatarMarkup(user, false) : "S";
    headerAvatar.setAttribute("role", "button");
    headerAvatar.setAttribute("tabindex", "0");
    headerAvatar.setAttribute("aria-label", "Profilni ochish");
    headerAvatar.title = "Profil";
  }

  if (sidebarAvatar) {
    sidebarAvatar.innerHTML = user ? profileAvatarMarkup(user, false) : "S";
  }

  if (sidebarName) {
    sidebarName.textContent = user ? displayName : "SEVENED foydalanuvchisi";
  }

  const welcomeName = $("#welcomeName");
  if (welcomeName) {
    welcomeName.textContent = user ? displayName + " 👋" : "👋";
  }

  if (sidebarCaption) {
    sidebarCaption.textContent =
      user ? "Shaxsiy profil" : "Tizimga kiring";
  }

  if (user) ensureProfileModal();

  updateProfileModalContent();
}


// ======================================================
// PROFIL MODAL
// ======================================================

function profileDisplayName(user = currentUser) {
  return user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "SEVENED foydalanuvchisi";
}

function profileAvatarMarkup(user = currentUser, large = false) {
  const url = user?.user_metadata?.avatar_url || "";
  if (url) return `<img src="${escapeHTML(url)}" alt="Profil rasmi" ${large ? 'class="profile-avatar-image-large"' : 'class="profile-avatar-image"'} />`;
  const initial = profileDisplayName(user).trim().charAt(0).toUpperCase() || "S";
  return `<span class="profile-avatar-initial">${escapeHTML(initial)}</span>`;
}

function ensureProfileModal() {
  if ($("#profileModal")) return;

  const modal = document.createElement("div");
  modal.id = "profileModal";
  modal.className = "profile-modal hidden";
  modal.setAttribute("aria-hidden", "true");
  modal.innerHTML = `
    <div class="profile-modal-backdrop" data-close-profile></div>
    <section class="profile-modal-card profile-modal-large profile-modal-single" role="dialog" aria-modal="true" aria-labelledby="profileModalTitle">
      <header class="profile-modal-header">
        <div class="profile-modal-brand">
          <img class="profile-brand-3d-logo" src="assets/brand/sevened-3d-blue-silver.svg" alt="SEVENED"/>
          <div class="profile-logo-word"><strong>SEVENED</strong><span>ACADEMY LAW</span></div>
        </div>
        <span class="profile-brand-divider"></span>
        <div class="profile-modal-heading">
          <h2 id="profileModalTitle" data-pi="profileTitle">Shaxsiy profil</h2>
          <p data-pi="profileSubtitle">Profil ma’lumotlaringizni boshqaring va sozlamalarni o‘zgartiring.</p>
        </div>
        <button class="profile-modal-close" id="closeProfile" type="button" aria-label="Yopish">×</button>
      </header>

      <div class="profile-single-content">
        <p class="profile-modal-status" id="profileModalStatus" role="status" aria-live="polite"></p>

        <section class="profile-hero-card">
          <div class="profile-avatar-column">
            <div class="profile-modal-avatar" id="profileAvatarLarge"></div>
            <button class="profile-avatar-camera" type="button" id="profileAvatarUploadTrigger" aria-label="Profil rasmini almashtirish">▧</button>
            <input type="file" id="profileAvatarFile" accept="image/png,image/jpeg,image/webp" hidden />
          </div>
          <div class="profile-identity-main">
            <div class="profile-name-line"><h3 id="profileDisplayName">SEVENED foydalanuvchisi</h3><span class="profile-vip-badge hidden" id="profileVipBadge">VIP ★</span><span class="profile-verified-mark" id="profileVerifiedMark" title="Email holati">✓</span></div>
            <p id="profileUsernameDisplay">@foydalanuvchi</p>
            <div class="profile-contact-line"><span class="profile-3d-symbol">✉</span><strong id="profileEmail">—</strong><em id="profileEmailStatus">Tekshirilmoqda</em></div>
            <div class="profile-contact-line"><span class="profile-3d-symbol">◷</span><span data-pi="memberSince">A’zolik sanasi</span><strong id="profileCreatedAt">—</strong></div>
            <button class="secondary-button profile-upload-button" type="button" id="profileAvatarUploadText" data-pi="changePhoto">Rasmni almashtirish</button>
          </div>
          <div class="profile-hero-side">
            <div class="profile-mini-brand-card">
              <img src="assets/brand/sevened-3d-blue-silver.svg" alt="" aria-hidden="true"/>
              <strong>SEVENED</strong><span>ACADEMY LAW</span><small id="profileAccountState">● Faol akkaunt</small>
            </div>
            <div class="profile-level-card">
              <span>✦ <b data-pi="accountLevel">Akkaunt holati</b></span>
              <strong id="profileRole">Foydalanuvchi</strong>
              <small id="profileLastSeen">Joriy sessiya</small>
            </div>
          </div>
        </section>

        <div class="profile-single-grid">
          <section class="profile-section-card">
            <div class="profile-card-heading">
              <div><h3 data-pi="personalDetails">Shaxsiy ma’lumotlar</h3><p data-pi="personalDetailsHint">Profilingizda ko‘rinadigan ma’lumotlarni tahrirlang.</p></div>
              <span class="profile-section-icon profile-3d-icon">✎</span>
            </div>
            <form id="profileIdentityForm" class="profile-form-grid">
              <label><span data-pi="fullName">Ism va familiya</span><input id="profileFullName" maxlength="80" autocomplete="name" required /></label>
              <label><span data-pi="username">Foydalanuvchi nomi</span><input id="profileUsername" maxlength="30" autocomplete="username" /></label>
              <label class="profile-form-wide"><span data-pi="emailAddress">Elektron pochta</span><input id="profileEmailReadonly" type="email" readonly /></label>
              <label class="profile-form-wide"><span data-pi="academyName">Akademiya</span><input id="profileAcademyName" value="SEVENED ACADEMY LAW" readonly /></label>
              <label><span data-pi="studyDirection">O‘quv yo‘nalishi</span><input id="profileStudyDirection" maxlength="80" placeholder="Masalan: Huquq"/></label>
              <label><span data-pi="studyGoal">Asosiy maqsad</span><input id="profileStudyGoal" maxlength="120" placeholder="Masalan: HMQA grantiga tayyorlanish"/></label>
              <div class="profile-form-wide profile-form-actions"><button class="primary-button" type="submit" id="profileSaveIdentity" data-pi="saveChanges">O‘zgarishlarni saqlash</button></div>
            </form>
          </section>

          <div class="profile-side-stack">
            <section class="profile-section-card">
              <div class="profile-card-heading"><div><h3 data-pi="personalSettings">Shaxsiy sozlamalar</h3><p data-pi="personalSettingsHint">Platforma ko‘rinishini o‘zingizga moslang.</p></div><span class="profile-section-icon profile-3d-icon">⚙</span></div>
              <div class="profile-preference-row"><div><strong data-pi="language">Til</strong><small data-pi="languageHint">Interfeys tilini tanlang.</small></div><select id="profileLanguageSelect"><option value="uz">🇺🇿 O‘zbekcha</option><option value="en">🇬🇧 English</option><option value="ru">🇷🇺 Русский</option><option value="tr">🇹🇷 Türkçe</option></select></div>
              <div class="profile-preference-row"><div><strong data-pi="appearance">Tizim ko‘rinishi</strong><small data-pi="appearanceHint">Qorong‘i yoki yorug‘ rejim.</small></div><select id="profileThemeSelect"><option value="dark" data-pi="darkMode">Qorong‘i</option><option value="light" data-pi="lightMode">Yorug‘</option></select></div>
              <div class="profile-preference-row"><div><strong data-pi="notifications">Bildirishnomalar</strong><small data-pi="notificationsHint">Brauzer bildirishnomalariga ruxsat berish.</small></div><label class="profile-toggle"><input type="checkbox" id="profileNotificationsToggle"><span></span></label></div>
              <p class="profile-preference-note" id="profileNotificationPermission"></p>
            </section>

            <section class="profile-section-card profile-security-compact">
              <div class="profile-card-heading"><div><h3 data-pi="changePassword">Parolni yangilash</h3><p data-pi="passwordHint">Yangi parol kamida 8 ta belgidan iborat bo‘lsin.</p></div><span class="profile-section-icon profile-3d-icon">◇</span></div>
              <form id="profilePasswordForm" class="profile-password-inline">
                <input id="profileNewPassword" type="password" minlength="8" autocomplete="new-password" placeholder="Yangi parol" required/>
                <input id="profileConfirmPassword" type="password" minlength="8" autocomplete="new-password" placeholder="Parolni tasdiqlang" required/>
                <button class="secondary-button" type="submit" data-pi="updatePassword">Parolni yangilash</button>
              </form>
            </section>
          </div>
        </div>
      </div>
      <footer class="profile-modal-footer profile-single-footer">
        <div class="profile-footer-account"><span class="profile-footer-status-dot"></span><span data-pi="activeAccount">Faol akkaunt</span></div>
        <button type="button" class="profile-nav-logout" id="profileLogout"><span>⇥</span><b data-pi="logout">Tizimdan chiqish</b></button>
        <button type="button" class="secondary-button" id="profileFooterClose" data-pi="close">Yopish</button>
      </footer>
    </section>
  `;
  document.body.appendChild(modal);

  modal.querySelectorAll("[data-close-profile]").forEach(el => el.addEventListener("click", closeProfileModal));
  $("#closeProfile")?.addEventListener("click", closeProfileModal);
  $("#profileFooterClose")?.addEventListener("click", closeProfileModal);

  $("#profileIdentityForm")?.addEventListener("submit", saveProfileIdentity);
  $("#profilePasswordForm")?.addEventListener("submit", updateProfilePassword);
  $("#profileAvatarUploadTrigger")?.addEventListener("click", () => $("#profileAvatarFile")?.click());
  $("#profileAvatarUploadText")?.addEventListener("click", () => $("#profileAvatarFile")?.click());
  $("#profileAvatarFile")?.addEventListener("change", uploadProfileAvatar);

  $("#profileLanguageSelect")?.addEventListener("change", event => {
    const top = $("#languageSelect");
    if (top) {
      top.value = event.target.value;
      top.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  $("#profileThemeSelect")?.addEventListener("change", event => {
    const next = event.target.value;
    const currentlyDark = document.documentElement.dataset.theme === "dark";
    if ((next === "dark") !== currentlyDark) $("#themeToggle")?.click();
  });
  $("#themeToggle")?.addEventListener("click", () => {
    const select = $("#profileThemeSelect");
    if (select) select.value = document.documentElement.dataset.theme || "dark";
  });
  $("#profileNotificationsToggle")?.addEventListener("change", async event => {
    const enabled = event.target.checked;
    if (enabled && "Notification" in window && Notification.permission === "default") {
      try { await Notification.requestPermission(); } catch (error) { console.warn("Notification permission request failed", error); }
    }
    try { localStorage.setItem("sevened-notifications-enabled", String(enabled)); } catch (error) { console.warn(error); }
    const appToggle = $("#notificationsToggle");
    if (appToggle) appToggle.checked = enabled;
    renderProfilePreferences();
  });

  $("#profileLogout")?.addEventListener("click", async () => {
    const button = $("#profileLogout");
    if (button) { button.disabled = true; button.textContent = profileLabel("loggingOut"); }
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
      setProfileStatus(profileLabel("logoutError") + error.message, true);
      if (button) { button.disabled = false; button.textContent = profileLabel("logout"); }
      return;
    }
    closeProfileModal();
  });

  applyProfileLanguage();
}

const profileTranslations = {
  uz: {
    profileTitle:"Shaxsiy profil", profileSubtitle:"Profil ma’lumotlaringizni boshqaring va sozlamalarni o‘zgartiring.", tabOverview:"Profil ma’lumotlari", tabAcademy:"Akademiya", tabStatistics:"Statistika", tabSecurity:"Xavfsizlik", tabPreferences:"Sozlamalar", tabMembership:"A’zolik va imtiyozlar", logout:"Tizimdan chiqish", memberSince:"A’zolik sanasi", changePhoto:"Rasmni almashtirish", accountLevel:"Akkaunt darajasi", personalDetails:"Shaxsiy ma’lumotlar", personalDetailsHint:"Profilingizda ko‘rinadigan ma’lumotlarni tahrirlang.", fullName:"Ism va familiya", username:"Foydalanuvchi nomi", emailAddress:"Elektron pochta", saveChanges:"O‘zgarishlarni saqlash", academyInfo:"Akademiya ma’lumotlari", academyInfoHint:"O‘quv yo‘nalishingiz va maqsadlaringizni belgilang.", academyName:"Akademiya nomi", studyDirection:"O‘quv yo‘nalishi", studyGoal:"Asosiy maqsad", saveAcademy:"Akademiya ma’lumotlarini saqlash", academyInfoPrivacy:"Bu ma’lumotlar akkauntingizga saqlanadi va keyingi kirishingizda ham qoladi.", learningStats:"O‘quv statistikasi", learningStatsHint:"Platformadagi haqiqiy faoliyatingiz asosida.", totalTasks:"Jami vazifalar", completedTasks:"Bajarilgan vazifalar", myGuides:"Qo‘llanmalarim", completionRate:"Bajarilish darajasi", overallProgress:"Umumiy rivojlanish", statsAccuracyNote:"Ko‘rsatkichlar vazifa va qo‘llanmalar ma’lumotlari asosida hisoblanadi; mavjud bo‘lmagan test ballari taxmin qilinmaydi.", statsFutureNote:"Test natijalari tizimga ulangach, ular ham bu statistikada ko‘rinadi.", accountSecurity:"Hisob xavfsizligi", accountSecurityHint:"Akkauntingizni himoyalash uchun parolni yangilang.", emailVerification:"Email tasdiqlanishi", lastSession:"Oxirgi kirish", twoFactor:"Ikki bosqichli himoya", twoFactorHint:"MFA sozlanmagan bo‘lsa, faollashtirilgan deb ko‘rsatilmaydi.", checkInSettings:"Sozlamalarni tekshiring", changePassword:"Parolni yangilash", passwordHint:"Yangi parol kamida 8 ta belgidan iborat bo‘lsin.", newPassword:"Yangi parol", confirmPassword:"Parolni tasdiqlang", updatePassword:"Parolni yangilash", personalSettings:"Shaxsiy sozlamalar", personalSettingsHint:"Platforma ko‘rinishini o‘zingizga moslang.", language:"Til", languageHint:"Interfeys tilini tanlang.", appearance:"Tizim ko‘rinishi", appearanceHint:"Qorong‘i yoki yorug‘ rejim.", notifications:"Bildirishnomalar", notificationsHint:"Brauzer bildirishnomalariga ruxsat berish.", darkMode:"Qorong‘i", lightMode:"Yorug‘", membershipLabel:"A’ZOLIK", registeredOn:"Ro‘yxatdan o‘tgan sana", accountType:"Akkaunt turi", accessNote:"Kirish huquqlari", close:"Yopish", profileFooterHint:"Ma’lumotlaringiz saqlanganda akkauntingiz yangilanadi.", activeAccount:"Faol akkaunt", inactiveAccount:"Faol sessiya yo‘q", verified:"Tasdiqlangan", unverified:"Tasdiqlanmagan", administrator:"Administrator", user:"Foydalanuvchi", standard:"Standart", currentSession:"Joriy sessiya", notAvailable:"Ma’lumot mavjud emas", notificationPermission:"Brauzer ruxsati: ", allowed:"ruxsat berilgan", denied:"bloklangan", defaultPermission:"so‘ralmagan", saving:"Saqlanmoqda…", saved:"Ma’lumotlar saqlandi.", saveError:"Saqlashda xatolik: ", imageError:"Rasm yuklanmadi: ", imageSize:"Rasm hajmi 3 MB dan oshmasin.", imageType:"PNG, JPG yoki WEBP formatini tanlang.", passwordMismatch:"Parollar mos kelmadi.", passwordSaved:"Parol yangilandi.", passwordError:"Parolni yangilashda xatolik: ", logoutError:"Chiqishda xatolik: ", loggingOut:"Chiqilmoqda…"
  },
  en: {
    profileTitle:"Personal profile", profileSubtitle:"Manage your profile information and preferences.", tabOverview:"Profile details", tabAcademy:"Academy", tabStatistics:"Statistics", tabSecurity:"Security", tabPreferences:"Preferences", tabMembership:"Membership", logout:"Sign out", memberSince:"Member since", changePhoto:"Change photo", accountLevel:"Account status", personalDetails:"Personal details", personalDetailsHint:"Edit the information shown on your profile.", fullName:"Full name", username:"Username", emailAddress:"Email address", saveChanges:"Save changes", academyInfo:"Academy information", academyInfoHint:"Set your study direction and goals.", academyName:"Academy name", studyDirection:"Study direction", studyGoal:"Main goal", saveAcademy:"Save academy details", academyInfoPrivacy:"These details are saved to your account.", learningStats:"Learning statistics", learningStatsHint:"Based on your actual activity on the platform.", totalTasks:"Total assignments", completedTasks:"Completed assignments", myGuides:"My study guides", completionRate:"Completion rate", overallProgress:"Overall progress", statsAccuracyNote:"Statistics use assignment and guide data; unavailable test scores are not estimated.", statsFutureNote:"Test results will appear here when the test system is connected.", accountSecurity:"Account security", accountSecurityHint:"Keep your account safe by updating your password.", emailVerification:"Email verification", lastSession:"Last sign-in", twoFactor:"Two-factor authentication", twoFactorHint:"MFA is not shown as enabled unless it is configured.", checkInSettings:"Check settings", changePassword:"Update password", passwordHint:"Your new password must have at least 8 characters.", newPassword:"New password", confirmPassword:"Confirm password", updatePassword:"Update password", personalSettings:"Personal preferences", personalSettingsHint:"Customize how the platform looks.", language:"Language", languageHint:"Choose the interface language.", appearance:"Appearance", appearanceHint:"Dark or light mode.", notifications:"Notifications", notificationsHint:"Allow browser notifications.", darkMode:"Dark", lightMode:"Light", membershipLabel:"MEMBERSHIP", registeredOn:"Registration date", accountType:"Account type", accessNote:"Access", close:"Close", profileFooterHint:"Your account will be updated when changes are saved.", activeAccount:"Active account", inactiveAccount:"No active session", verified:"Verified", unverified:"Not verified", administrator:"Administrator", user:"User", standard:"Standard", currentSession:"Current session", notAvailable:"Not available", notificationPermission:"Browser permission: ", allowed:"allowed", denied:"blocked", defaultPermission:"not requested", saving:"Saving…", saved:"Profile saved.", saveError:"Could not save: ", imageError:"Image upload failed: ", imageSize:"Image must be 3 MB or smaller.", imageType:"Choose a PNG, JPG or WEBP image.", passwordMismatch:"Passwords do not match.", passwordSaved:"Password updated.", passwordError:"Password update failed: ", logoutError:"Sign out failed: ", loggingOut:"Signing out…"
  },
  ru: {
    profileTitle:"Личный профиль", profileSubtitle:"Управляйте данными профиля и настройками.", tabOverview:"Данные профиля", tabAcademy:"Академия", tabStatistics:"Статистика", tabSecurity:"Безопасность", tabPreferences:"Настройки", tabMembership:"Членство", logout:"Выйти", memberSince:"Дата регистрации", changePhoto:"Изменить фото", accountLevel:"Статус аккаунта", personalDetails:"Личные данные", personalDetailsHint:"Измените информацию вашего профиля.", fullName:"Имя и фамилия", username:"Имя пользователя", emailAddress:"Электронная почта", saveChanges:"Сохранить изменения", academyInfo:"Данные академии", academyInfoHint:"Укажите направление обучения и цель.", academyName:"Название академии", studyDirection:"Направление обучения", studyGoal:"Основная цель", saveAcademy:"Сохранить данные академии", academyInfoPrivacy:"Эти данные сохраняются в вашем аккаунте.", learningStats:"Учебная статистика", learningStatsHint:"На основе вашей активности на платформе.", totalTasks:"Всего заданий", completedTasks:"Выполнено заданий", myGuides:"Мои материалы", completionRate:"Процент выполнения", overallProgress:"Общий прогресс", statsAccuracyNote:"Статистика основана на заданиях и материалах; отсутствующие результаты тестов не выдумываются.", statsFutureNote:"Результаты тестов появятся после подключения системы тестирования.", accountSecurity:"Безопасность аккаунта", accountSecurityHint:"Защитите аккаунт, обновив пароль.", emailVerification:"Подтверждение email", lastSession:"Последний вход", twoFactor:"Двухфакторная защита", twoFactorHint:"MFA не отображается включённой, если она не настроена.", checkInSettings:"Проверьте настройки", changePassword:"Обновить пароль", passwordHint:"Новый пароль должен содержать не менее 8 символов.", newPassword:"Новый пароль", confirmPassword:"Подтвердите пароль", updatePassword:"Обновить пароль", personalSettings:"Личные настройки", personalSettingsHint:"Настройте внешний вид платформы.", language:"Язык", languageHint:"Выберите язык интерфейса.", appearance:"Внешний вид", appearanceHint:"Тёмная или светлая тема.", notifications:"Уведомления", notificationsHint:"Разрешить уведомления браузера.", darkMode:"Тёмная", lightMode:"Светлая", membershipLabel:"ЧЛЕНСТВО", registeredOn:"Дата регистрации", accountType:"Тип аккаунта", accessNote:"Доступ", close:"Закрыть", profileFooterHint:"После сохранения данные аккаунта обновятся.", activeAccount:"Активный аккаунт", inactiveAccount:"Нет активной сессии", verified:"Подтверждён", unverified:"Не подтверждён", administrator:"Администратор", user:"Пользователь", standard:"Стандартный", currentSession:"Текущая сессия", notAvailable:"Нет данных", notificationPermission:"Разрешение браузера: ", allowed:"разрешено", denied:"заблокировано", defaultPermission:"не запрашивалось", saving:"Сохранение…", saved:"Профиль сохранён.", saveError:"Ошибка сохранения: ", imageError:"Ошибка загрузки изображения: ", imageSize:"Изображение должно быть не более 3 МБ.", imageType:"Выберите PNG, JPG или WEBP.", passwordMismatch:"Пароли не совпадают.", passwordSaved:"Пароль обновлён.", passwordError:"Ошибка обновления пароля: ", logoutError:"Ошибка выхода: ", loggingOut:"Выход…"
  },
  tr: {
    profileTitle:"Kişisel profil", profileSubtitle:"Profil bilgilerinizi ve tercihlerinizi yönetin.", tabOverview:"Profil bilgileri", tabAcademy:"Akademi", tabStatistics:"İstatistikler", tabSecurity:"Güvenlik", tabPreferences:"Ayarlar", tabMembership:"Üyelik", logout:"Çıkış yap", memberSince:"Üyelik tarihi", changePhoto:"Fotoğrafı değiştir", accountLevel:"Hesap durumu", personalDetails:"Kişisel bilgiler", personalDetailsHint:"Profilinizde görünen bilgileri düzenleyin.", fullName:"Ad ve soyad", username:"Kullanıcı adı", emailAddress:"E-posta", saveChanges:"Değişiklikleri kaydet", academyInfo:"Akademi bilgileri", academyInfoHint:"Eğitim alanınızı ve hedefinizi belirleyin.", academyName:"Akademi adı", studyDirection:"Eğitim alanı", studyGoal:"Ana hedef", saveAcademy:"Akademi bilgilerini kaydet", academyInfoPrivacy:"Bu bilgiler hesabınıza kaydedilir.", learningStats:"Öğrenme istatistikleri", learningStatsHint:"Platformdaki gerçek etkinliğinize dayanır.", totalTasks:"Toplam görev", completedTasks:"Tamamlanan görevler", myGuides:"Ders materyallerim", completionRate:"Tamamlanma oranı", overallProgress:"Genel ilerleme", statsAccuracyNote:"İstatistikler görev ve materyal verilerini kullanır; mevcut olmayan test puanları tahmin edilmez.", statsFutureNote:"Test sistemi bağlandığında sonuçlar burada gösterilir.", accountSecurity:"Hesap güvenliği", accountSecurityHint:"Parolanızı güncelleyerek hesabınızı koruyun.", emailVerification:"E-posta doğrulaması", lastSession:"Son giriş", twoFactor:"İki aşamalı koruma", twoFactorHint:"MFA yapılandırılmadıysa etkin olarak gösterilmez.", checkInSettings:"Ayarları kontrol edin", changePassword:"Parolayı güncelle", passwordHint:"Yeni parola en az 8 karakter olmalıdır.", newPassword:"Yeni parola", confirmPassword:"Parolayı onayla", updatePassword:"Parolayı güncelle", personalSettings:"Kişisel ayarlar", personalSettingsHint:"Platform görünümünü özelleştirin.", language:"Dil", languageHint:"Arayüz dilini seçin.", appearance:"Görünüm", appearanceHint:"Koyu veya açık tema.", notifications:"Bildirimler", notificationsHint:"Tarayıcı bildirimlerine izin verin.", darkMode:"Koyu", lightMode:"Açık", membershipLabel:"ÜYELİK", registeredOn:"Kayıt tarihi", accountType:"Hesap türü", accessNote:"Erişim", close:"Kapat", profileFooterHint:"Kaydedildiğinde hesabınız güncellenir.", activeAccount:"Aktif hesap", inactiveAccount:"Aktif oturum yok", verified:"Doğrulandı", unverified:"Doğrulanmadı", administrator:"Yönetici", user:"Kullanıcı", standard:"Standart", currentSession:"Geçerli oturum", notAvailable:"Bilgi yok", notificationPermission:"Tarayıcı izni: ", allowed:"izin verildi", denied:"engellendi", defaultPermission:"istenmedi", saving:"Kaydediliyor…", saved:"Profil kaydedildi.", saveError:"Kaydetme hatası: ", imageError:"Resim yükleme hatası: ", imageSize:"Resim 3 MB veya daha küçük olmalıdır.", imageType:"PNG, JPG veya WEBP seçin.", passwordMismatch:"Parolalar eşleşmiyor.", passwordSaved:"Parola güncellendi.", passwordError:"Parola güncelleme hatası: ", logoutError:"Çıkış hatası: ", loggingOut:"Çıkış yapılıyor…"
  }
};

function profileLabel(key) {
  return profileTranslations[activeLanguage]?.[key] || profileTranslations.uz[key] || key;
}

function applyProfileLanguage() {
  const copy = profileTranslations[activeLanguage] || profileTranslations.uz;
  document.querySelectorAll("#profileModal [data-pi]").forEach(el => {
    const key = el.dataset.pi;
    if (copy[key]) el.textContent = copy[key];
  });
  const langSelect = $("#profileLanguageSelect");
  if (langSelect) langSelect.value = activeLanguage;
  const placeholderKeys = {
    profileFullName:"fullName", profileUsername:"username",
    profileStudyDirection:"studyDirection", profileStudyGoal:"studyGoal",
    profileNewPassword:"newPassword", profileConfirmPassword:"confirmPassword"
  };
  Object.entries(placeholderKeys).forEach(([id,key]) => {
    const field = $("#" + id);
    if (field) field.placeholder = copy[key] || "";
  });
  const themeSelect = $("#profileThemeSelect");
  if (themeSelect) themeSelect.value = document.documentElement.dataset.theme || "light";
  renderProfilePreferences();
}

function setProfileStatus(message = "", isError = false) {
  const node = $("#profileModalStatus");
  if (!node) return;
  node.textContent = message;
  node.classList.toggle("is-error", Boolean(isError));
  node.classList.toggle("is-success", Boolean(message) && !isError);
}

function switchProfilePane(name) {
  document.querySelectorAll("[data-profile-tab]").forEach(button => button.classList.toggle("active", button.dataset.profileTab === name));
  document.querySelectorAll("[data-profile-pane]").forEach(pane => {
    const active = pane.dataset.profilePane === name;
    pane.hidden = !active;
    pane.classList.toggle("active", active);
  });
  setProfileStatus("");
}

function profileDate(value) {
  if (!value) return profileLabel("notAvailable");
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return profileLabel("notAvailable");
  const locale = ({uz:"uz-UZ",en:"en-GB",ru:"ru-RU",tr:"tr-TR"})[activeLanguage] || "uz-UZ";
  return new Intl.DateTimeFormat(locale, { day:"2-digit", month:"long", year:"numeric" }).format(date);
}

function renderProfilePreferences() {
  const notificationToggle = $("#profileNotificationsToggle");
  if (notificationToggle) notificationToggle.checked = localStorage.getItem("sevened-notifications-enabled") === "true";
  const status = $("#profileNotificationPermission");
  if (status) {
    let permission = "default";
    if ("Notification" in window) permission = Notification.permission;
    const label = permission === "granted" ? profileLabel("allowed") : permission === "denied" ? profileLabel("denied") : profileLabel("defaultPermission");
    status.textContent = profileLabel("notificationPermission") + label;
  }
  const theme = $("#profileThemeSelect");
  if (theme) theme.value = document.documentElement.dataset.theme || "light";
  const language = $("#profileLanguageSelect");
  if (language) language.value = activeLanguage;
}

function renderProfileStats() {
  const allTasks = [...(Array.isArray(tasks) ? tasks : []), ...(Array.isArray(archivedTasks) ? archivedTasks : [])];
  const total = allTasks.length;
  const completed = allTasks.filter(task => Boolean(task.done)).length;
  const guidesTotal = Array.isArray(guides) ? guides.length : 0;
  const rate = total ? Math.round((completed / total) * 100) : 0;
  const set = (id, value) => { const node = $("#" + id); if (node) node.textContent = String(value); };
  set("profileStatTasks", total);
  set("profileStatCompleted", completed);
  set("profileStatGuides", guidesTotal);
  set("profileStatRate", rate + "%");
  set("profileProgressLabel", rate + "%");
  const bar = $("#profileProgressBar");
  if (bar) bar.style.width = rate + "%";
}

function updateProfileModalContent() {
  if (!$("#profileModal")) return;
  const user = currentUser;
  if (!user) return;
  const metadata = user.user_metadata || {};
  const displayName = profileDisplayName(user);
  const username = metadata.username || user.email?.split("@")[0] || "";
  const avatar = $("#profileAvatarLarge");
  if (avatar) avatar.innerHTML = profileAvatarMarkup(user, true);
  const set = (id, value) => {
    const node = $("#" + id);
    if (!node) return;
    if (node instanceof HTMLInputElement || node instanceof HTMLSelectElement || node instanceof HTMLTextAreaElement) node.value = value ?? "";
    else node.textContent = value ?? "";
  };
  set("profileDisplayName", displayName);
  set("profileUsernameDisplay", "@" + username.replace(/^@/, ""));
  set("profileEmail", user.email || profileLabel("notAvailable"));
  set("profileEmailReadonly", user.email || "");
  set("profileFullName", displayName === "SEVENED foydalanuvchisi" ? "" : displayName);
  set("profileUsername", username);
  set("profileAcademyName", metadata.academy_name || "SEVENED ACADEMY LAW");
  set("profileStudyDirection", metadata.study_direction || "");
  set("profileStudyGoal", metadata.study_goal || "");
  set("profileCreatedAt", profileDate(user.created_at));
  set("profileMembershipDate", profileDate(user.created_at));
  set("profileLastSignIn", profileDate(user.last_sign_in_at));
  const verified = Boolean(user.email_confirmed_at || user.confirmed_at);
  set("profileEmailStatus", verified ? profileLabel("verified") : profileLabel("unverified"));
  const verifiedMark = $("#profileVerifiedMark");
  if (verifiedMark) {
    verifiedMark.textContent = verified ? "✓" : "!";
    verifiedMark.classList.toggle("is-unverified", !verified);
  }
  set("profileVerificationDetail", verified ? profileLabel("verified") : profileLabel("unverified"));
  set("profileVerificationBadge", verified ? "✓ " + profileLabel("verified") : "! " + profileLabel("unverified"));
  $("#profileVerificationBadge")?.classList.toggle("is-verified", verified);
  set("profileAccountState", "● " + profileLabel("activeAccount"));
  const isAdmin = currentUserIsAdmin;
  const isVip = currentUserIsVip;
  const vipBadge = $("#profileVipBadge");
if (vipBadge) {
  vipBadge.classList.toggle("hidden", !isVip);
}
  set("profileRole", isAdmin ? profileLabel("administrator") : profileLabel("user"));
  set("profileMembershipRole", isAdmin ? profileLabel("administrator") : profileLabel("user"));
  set("profileMembershipType", isAdmin ? profileLabel("administrator") : profileLabel("standard"));
  set("profileMembershipStatus", profileLabel("activeAccount").toUpperCase());
  set("profileMembershipName", metadata.academy_name || "SEVENED ACADEMY LAW");
  set("profileAccessNote", isAdmin ? profileLabel("administrator") : profileLabel("user"));
  set("profileLastSeen", user.last_sign_in_at ? profileDate(user.last_sign_in_at) : profileLabel("currentSession"));
  renderProfileStats();
  applyProfileLanguage();
}

async function saveProfileIdentity(event) {
  event.preventDefault();
  if (!currentUser) return;
  const fullName = $("#profileFullName")?.value.trim() || "";
  const username = $("#profileUsername")?.value.trim().replace(/^@/, "") || "";
  const studyDirection = $("#profileStudyDirection")?.value.trim() || "";
  const studyGoal = $("#profileStudyGoal")?.value.trim() || "";
  if (!fullName) { setProfileStatus(profileLabel("fullName") + " — required", true); return; }
  const button = $("#profileSaveIdentity");
  if (button) { button.disabled = true; button.textContent = profileLabel("saving"); }
  const metadata = {
    ...(currentUser.user_metadata || {}),
    full_name: fullName,
    username,
    academy_name: "SEVENED ACADEMY LAW",
    study_direction: studyDirection,
    study_goal: studyGoal
  };
  const { data, error } = await supabaseClient.auth.updateUser({ data: metadata });
  if (button) { button.disabled = false; button.textContent = profileLabel("saveChanges"); }
  if (error) { setProfileStatus(profileLabel("saveError") + error.message, true); return; }
  currentUser = data.user || currentUser;
  updateAuthUI(currentUser);
  updateProfileModalContent();
  setProfileStatus(profileLabel("saved"));
}

async function saveProfileAcademy(event) {
  event.preventDefault();
  if (!currentUser) return;
  const metadata = {
    ...(currentUser.user_metadata || {}),
    academy_name: "SEVENED ACADEMY LAW",
    study_direction: $("#profileStudyDirection")?.value.trim() || "",
    study_goal: $("#profileStudyGoal")?.value.trim() || ""
  };
  const { data, error } = await supabaseClient.auth.updateUser({ data: metadata });
  if (error) { setProfileStatus(profileLabel("saveError") + error.message, true); return; }
  currentUser = data.user || currentUser;
  updateAuthUI(currentUser);
  setProfileStatus(profileLabel("saved"));
}

async function updateProfilePassword(event) {
  event.preventDefault();
  if (!currentUser) return;
  const password = $("#profileNewPassword")?.value || "";
  const confirmation = $("#profileConfirmPassword")?.value || "";
  if (password.length < 8) { setProfileStatus(profileLabel("passwordHint"), true); return; }
  if (password !== confirmation) { setProfileStatus(profileLabel("passwordMismatch"), true); return; }
  const { error } = await supabaseClient.auth.updateUser({ password });
  if (error) { setProfileStatus(profileLabel("passwordError") + error.message, true); return; }
  $("#profilePasswordForm")?.reset();
  setProfileStatus(profileLabel("passwordSaved"));
}

async function uploadProfileAvatar(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file || !currentUser) return;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { setProfileStatus(profileLabel("imageType"), true); return; }
  if (file.size > 3 * 1024 * 1024) { setProfileStatus(profileLabel("imageSize"), true); return; }
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${currentUser.id}/avatar-${Date.now()}.${extension}`;
  setProfileStatus(profileLabel("saving"));
  const { error: uploadError } = await supabaseClient.storage.from("profile-avatars").upload(path, file, { upsert: true, contentType: file.type, cacheControl: "3600" });
  if (uploadError) { setProfileStatus(profileLabel("imageError") + uploadError.message, true); return; }
  const { data: publicData } = supabaseClient.storage.from("profile-avatars").getPublicUrl(path);
  const metadata = { ...(currentUser.user_metadata || {}), avatar_url: publicData.publicUrl };
  const { data, error } = await supabaseClient.auth.updateUser({ data: metadata });
  if (error) { setProfileStatus(profileLabel("imageError") + error.message, true); return; }
  currentUser = data.user || currentUser;
  updateAuthUI(currentUser);
  setProfileStatus(profileLabel("saved"));
}


function openProfileModal() {
  if (!currentUser) {
    showMessage("Profilni ko‘rish uchun avval tizimga kiring.");
    return;
  }
  ensureProfileModal();
  updateProfileModalContent();
  const modal = $("#profileModal");
  if (!modal) return;
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("profile-modal-open");
  $("#closeProfile")?.focus();
}

function closeProfileModal() {
  const modal = $("#profileModal");
  if (!modal) return;
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("profile-modal-open");
}

function bindProfileTriggers() {
  const sidebarProfile = $(".sidebar-bottom");
  const headerAvatar = $(".header-avatar");

  [sidebarProfile, headerAvatar]
    .filter(Boolean)
    .forEach(element => {

      element.style.cursor = "pointer";

      element.addEventListener("click", openProfileModal);

      element.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openProfileModal();
        }
      });
    });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeProfileModal();
  });
}


// ======================================================
// SUPABASE AUTH HOLATI
// ======================================================

supabaseClient.auth.onAuthStateChange((event, session) => {
  updateAuthUI(session?.user || null);

  if (event === "SIGNED_IN") {
    setTimeout(async () => {
  await loadCurrentUserAccess(currentUser);
      loadTasks();
      loadGuides();
      loadAssistantState();
      loadStoreProducts();
      loadMyStoreOrders();
      handleStorePaymentReturn();
    }, 0);
  }

  if (event === "SIGNED_OUT") {
    currentUserIsAdmin = false;
currentUserIsVip = false;
    tasks = [];
    guides = [];
    renderTasks();
    renderGuides();
    assistantOwnedAnimals = new Set(["penguin"]);
    activeAssistantAnimal = "penguin";
    assistantSchemaReady = false;
    assistantFirstChoiceCompleted = false;
    assistantHidden = false;
    closeAssistantOnboarding();
    renderAnimalStore();
    applyAssistantHiddenState();
    inventoryOwnedItems = new Set(); inventoryEquipment = {}; inventorySchemaReady = false; renderInventory();
    storeProducts = []; myStoreOrders = []; renderStoreProducts(); renderMyStoreOrders();
  }
});


async function checkExistingSession() {
  const { data, error } =
    await supabaseClient.auth.getSession();

  if (error) {
    console.error(error);
    return;
  }

  updateAuthUI(data.session?.user || null);
  if (data.session?.user) {
  await loadCurrentUserAccess(data.session.user);
}
  examDateCloudLoadedFor = null;
  await renderExamCountdown();

  if (data.session?.user) {
    await Promise.all([
      loadTasks(),
      loadGuides(),
      loadAssistantState(),
      loadStoreProducts(),
      loadMyStoreOrders()
    ]);
  }
}


// ======================================================
// SANA
// ======================================================

function setTodayDate() {
  const dateElement = $("#todayDate");
  if (!dateElement) return;

  dateElement.textContent =
    new Date().toLocaleDateString("uz-UZ", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
}


// ======================================================
// VAZIFALARNI CLOUD'DAN YUKLASH
// ======================================================

async function loadTasks() {
  if (!currentUser) {
    tasks = [];
    renderTasks();
    return;
  }

  const userId = currentUser.id;

  try {
    const { data, error } = await supabaseClient
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!currentUser || currentUser.id !== userId) return;

    tasks = (data || []).map(task => ({
      id: task.id,
      title: task.title,
      subject: task.subject || "Umumiy",
      done: task.done,
      important: task.important,
      createdAt: task.created_at || null
    }));

    archiveExpiredTasks();
    renderTasks();

  } catch (error) {
    console.error(error);
    showMessage(
      "Vazifalarni yuklashda xatolik: " + error.message
    );
  }
}


// ======================================================
// STATISTIKA
// ======================================================

function updateStatistics() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.done).length;
  const remaining = total - completed;

  const percent = total === 0
    ? 0
    : Math.round((completed / total) * 100);

  $("#totalTasks").textContent = total;
  $("#completedTasks").textContent = completed;
  $("#remainingTasks").textContent = remaining;
  $("#progressPercent").textContent = percent + "%";
  $("#progressBar").style.width = percent + "%";

  $("#resultCompleted").textContent = completed;
  $("#resultRemaining").textContent = remaining;
  $("#resultPercent").textContent = percent + "%";

  const ring = $("#homeProgressRing");
  const ringLabel = $("#homeProgressLabel");
  const weeklyPercent = $("#homeWeeklyPercent");
  if (ring) ring.style.setProperty("--progress", percent + "%");
  if (ringLabel) ringLabel.textContent = percent + "%";
  if (weeklyPercent) weeklyPercent.textContent = percent + "%";
  renderWeeklyActivity();
  renderResultsInsights();
}


// ======================================================
// VAZIFALARNI KO‘RSATISH
// ======================================================

function getArchiveStorageKey() {
  return `sevened-task-archive-${currentUser?.id || "guest"}`;
}

function readArchivedTasks() {
  try { return JSON.parse(localStorage.getItem(getArchiveStorageKey()) || "[]"); }
  catch { return []; }
}

function writeArchivedTasks() {
  try { localStorage.setItem(getArchiveStorageKey(), JSON.stringify(archivedTasks)); }
  catch (error) { console.warn("Task archive could not be saved locally.", error); }
}

function archiveExpiredTasks() {
  const now = Date.now();
  const keep = [];
  const expired = [];
  tasks.forEach(task => {
    const created = task.createdAt ? new Date(task.createdAt).getTime() : now;
    if (Number.isFinite(created) && now - created >= 24 * 60 * 60 * 1000) expired.push(task);
    else keep.push(task);
  });
  if (expired.length) {
    archivedTasks = [...expired, ...archivedTasks].slice(0, 500);
    tasks = keep;
    writeArchivedTasks();
  }
}

function renderTaskArchive() {
  const list = $("#taskArchiveList");
  const count = $("#archivedTaskCount");
  if (!list || !count) return;
  count.textContent = `${archivedTasks.length} ta`;
  list.innerHTML = archivedTasks.length ? archivedTasks.map(task => `
    <div class="archived-task-row"><span class="archived-task-check">✓</span><span><strong>${escapeHTML(task.title)}</strong><small>${escapeHTML(task.subject || "Umumiy")} · Arxivlangan</small></span></div>
  `).join("") : `<p class="muted small archive-empty">Arxiv hozircha bo‘sh.</p>`;
}

function renderTasks() {
  archiveExpiredTasks();
  const list = $("#taskList");
  list.innerHTML = "";

  tasks.forEach(task => {
    const item = document.createElement("div");

    item.className =
      `task-item ${task.done ? "done" : ""}`;

    item.innerHTML = `
      <input
        class="task-check"
        type="checkbox"
        data-action="toggle"
        data-id="${escapeHTML(task.id)}"
        ${task.done ? "checked" : ""}
      >

      <div class="task-info">
        <div class="task-title">
          ${escapeHTML(task.title)}
        </div>

        <div class="task-subject">
          ${escapeHTML(task.subject)}
        </div>
      </div>

      <button
        class="task-star ${task.important ? "selected" : ""}"
        data-action="star"
        data-id="${escapeHTML(task.id)}"
        type="button"
        aria-label="Muhimligini almashtirish"
      >★</button>

      <button
        class="task-delete"
        data-action="delete"
        data-id="${escapeHTML(task.id)}"
        type="button"
        aria-label="Vazifani o‘chirish"
      >✕</button>
    `;

    list.appendChild(item);
  });

  $("#emptyTasks").classList.toggle(
    "hidden",
    tasks.length > 0
  );

  $("#taskCount").textContent = tasks.length + " ta";

  updateStatistics();
  renderHomeTaskPreview();
}

function renderWeeklyActivity() {
  const chart = document.querySelector(".weekly-bars");
  if (!chart) return;

  const labels = ["Du", "Se", "Ch", "Pa", "Ju", "Sha", "Ya"];
  const today = new Date();
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  const counts = Array(7).fill(0);

  tasks.forEach(task => {
    if (!task.createdAt) return;
    const date = new Date(task.createdAt);
    date.setHours(0, 0, 0, 0);
    const index = Math.round((date - start) / 86400000);
    if (index >= 0 && index < 7) counts[index] += 1;
  });

  const max = Math.max(1, ...counts);
  chart.innerHTML = counts.map((count, index) => {
    const height = count ? Math.max(12, Math.round((count / max) * 100)) : 5;
    return `<span style="--bar:${height}%" title="${count} ta vazifa"><i>${labels[index]}</i></span>`;
  }).join("");
}


function renderHomeTaskPreview() {
  const container = $("#homeTaskPreview");
  if (!container) return;

  const previewTasks = tasks.slice(0, 3);
  if (!previewTasks.length) {
    container.innerHTML = `<div class="home-empty-state">${homeText.emptyTasks}</div>`;
    return;
  }

  container.innerHTML = previewTasks.map(task => {
    const done = Boolean(task.done);
    const percent = done ? 100 : 0;
    const subject = escapeHTML(task.subject || "Umumiy");
    const title = escapeHTML(task.title || "Vazifa");
    return `
      <a class="home-task-row" href="#tasks">
        <span class="home-task-symbol" aria-hidden="true">${subject.toLowerCase().includes("huquq") ? '<svg class="ui-icon" viewBox="0 0 24 24"><path d="M12 3v18M7 6h10M5 6l-3 7h6zM19 6l-3 7h6zM8 21h8"/></svg>' : '<svg class="ui-icon" viewBox="0 0 24 24"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg>'}</span>
        <span class="home-task-meta"><strong>${subject}</strong><small>${title}</small></span>
        <span class="home-task-meter"><span><i style="width:${percent}%"></i></span><small>${percent}%</small></span>
        <span class="home-task-status ${done ? "done" : ""}">${done ? homeText.taskDone : homeText.taskInProgress}</span>
        <span class="home-task-arrow" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></span>
      </a>`;
  }).join("");
}


// ======================================================
// VAZIFA FORMASI
// ======================================================

function openTaskForm() {
  $("#taskForm").classList.remove("hidden");
  $("#taskTitle").focus();
}

function closeTaskForm() {
  $("#taskForm").classList.add("hidden");
  $("#taskForm").reset();
}

$("#addTaskButton").addEventListener("click", openTaskForm);
$("#quickAddTask").addEventListener("click", openTaskForm);
$("#cancelTask").addEventListener("click", closeTaskForm);


// ======================================================
// YANGI VAZIFANI SAQLASH
// ======================================================

$("#taskForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) {
    showMessage("Avval akkauntingizga kiring.");
    return;
  }

  const title = $("#taskTitle").value.trim();
  const subject = $("#taskSubject").value;

  if (!title) return;

  const button =
    $("#taskForm button[type='submit']");

  button.disabled = true;

  try {
    const { data, error } = await supabaseClient
      .from("tasks")
      .insert({
        user_id: currentUser.id,
        title,
        subject,
        done: false,
        important: false
      })
      .select()
      .single();

    if (error) throw error;

    tasks.unshift({
      id: data.id,
      title: data.title,
      subject: data.subject,
      done: data.done,
      important: data.important,
      createdAt: data.created_at || new Date().toISOString()
    });

    renderTasks();
    closeTaskForm();

  } catch (error) {
    console.error(error);
    showMessage("Vazifa saqlanmadi: " + error.message);

  } finally {
    button.disabled = false;
  }
});


// ======================================================
// VAZIFA HOLATINI O‘ZGARTIRISH
// ======================================================

$("#taskList").addEventListener("change", async event => {
  const checkbox = event.target.closest(
    '[data-action="toggle"]'
  );

  if (!checkbox || !currentUser) return;

  const task = tasks.find(
    item => item.id === checkbox.dataset.id
  );

  if (!task) return;

  const oldValue = task.done;
  task.done = checkbox.checked;

  renderTasks();

  const { error } = await supabaseClient
    .from("tasks")
    .update({ done: task.done })
    .eq("id", task.id)
    .eq("user_id", currentUser.id);

  if (error) {
    task.done = oldValue;
    renderTasks();
    showMessage(error.message);
  }
});


// ======================================================
// VAZIFA MUHIMLIGI VA O‘CHIRISH
// ======================================================

$("#taskList").addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");

  if (!button || !currentUser) return;

  const task = tasks.find(
    item => item.id === button.dataset.id
  );

  if (!task) return;

  if (button.dataset.action === "star") {
    const oldValue = task.important;
    task.important = !oldValue;

    renderTasks();

    const { error } = await supabaseClient
      .from("tasks")
      .update({ important: task.important })
      .eq("id", task.id)
      .eq("user_id", currentUser.id);

    if (error) {
      task.important = oldValue;
      renderTasks();
      showMessage(error.message);
    }
  }

  if (button.dataset.action === "delete") {
    if (!confirm("Vazifani o‘chirmoqchimisiz?")) return;

    const oldTasks = [...tasks];

    tasks = tasks.filter(
      item => item.id !== task.id
    );

    renderTasks();

    const { error } = await supabaseClient
      .from("tasks")
      .delete()
      .eq("id", task.id)
      .eq("user_id", currentUser.id);

    if (error) {
      tasks = oldTasks;
      renderTasks();
      showMessage(error.message);
    }
  }
});


// ======================================================
// QO‘LLANMALARNI CLOUD'DAN YUKLASH
// ======================================================

async function loadGuides() {
  if (!currentUser) {
    guides = [];
    renderGuides();
    return;
  }

  const userId = currentUser.id;

  try {
    const { data, error } = await supabaseClient
      .from("guides")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!currentUser || currentUser.id !== userId) return;

    guides = (data || []).map(row => ({
      id: row.id,
      title: row.title,
      category: row.category || "Boshqa",
      content: row.content || "",
      filePath: row.file_path,
      fileName: row.file_name,
      fileType: row.file_type,
      type: row.file_path ? "file" : "text"
    }));

    renderGuides();

  } catch (error) {
    console.error(error);
    showMessage(
      "Qo‘llanmalarni yuklashda xatolik: " + error.message
    );
  }
}


// ======================================================
// QO‘LLANMA TAHRIRLASH
// ======================================================

function openGuideEditor(guide = null) {
  if (!currentUser) {
    showMessage("Qo‘llanma yaratish uchun avval akkauntingizga kiring.");
    return;
  }
  editingGuideId = guide ? guide.id : null;

  $("#guideForm").reset();

  $("#editorHeading").textContent = guide
    ? "Qo‘llanmani tahrirlash"
    : "Yangi qo‘llanma";

  if (guide) {
    $("#guideTitle").value = guide.title || "";
    $("#guideCategory").value = guide.category || "Boshqa";
    $("#guideContent").value = guide.content || "";
  }

  $("#guideEditor").classList.remove("hidden");

  $("#guideEditor").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  $("#guideTitle").focus();
}

function closeGuideEditor() {
  $("#guideEditor").classList.add("hidden");
  $("#guideForm").reset();
  editingGuideId = null;
}

$("#createGuide").addEventListener("click", () => openGuideEditor());
$("#closeEditor").addEventListener("click", closeGuideEditor);
$("#cancelGuide").addEventListener("click", closeGuideEditor);


// ======================================================
// QO‘LLANMANI SAQLASH
// ======================================================

$("#guideForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) {
    showMessage("Avval akkauntingizga kiring.");
    return;
  }

  const title = $("#guideTitle").value.trim();
  const category = $("#guideCategory").value;
  const content = $("#guideContent").value.trim();

  if (!title) {
    showMessage("Qo‘llanma nomini kiriting.");
    return;
  }

  const userId = currentUser.id;
  const button = $("#guideForm button[type='submit']");

  button.disabled = true;

  try {
    const values = {
      title,
      category,
      content
    };

    let result;

    if (editingGuideId) {
      result = await supabaseClient
        .from("guides")
        .update(values)
        .eq("id", editingGuideId)
        .eq("user_id", userId);

    } else {
      result = await supabaseClient
        .from("guides")
        .insert({
          ...values,
          user_id: userId
        });
    }

    if (result.error) throw result.error;

    await loadGuides();
    closeGuideEditor();

    showMessage("Qo‘llanma saqlandi!");

  } catch (error) {
    console.error(error);
    showMessage("Saqlashda xatolik: " + error.message);

  } finally {
    button.disabled = false;
  }
});


// ======================================================
// FAYL NOMINI XAVFSIZ QILISH
// ======================================================

function safeFileName(name) {
  return String(name || "guide-file")
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "_")
    .slice(0, 100) || "guide-file";
}


// ======================================================
// FAYL YUKLASH
// ======================================================

$("#uploadGuide").addEventListener("click", () => {
  $("#guideFile").click();
});

$("#guideFile").addEventListener("change", async event => {
  const files = Array.from(event.target.files || []);

  if (!files.length) return;

  if (!currentUser) {
    showMessage("Avval akkauntingizga kiring.");
    event.target.value = "";
    return;
  }

  const allowed = [
    "pdf", "doc", "docx", "png", "jpg", "jpeg"
  ];

  const userId = currentUser.id;

  for (const file of files) {
    const extension = file.name
      .split(".")
      .pop()
      .toLowerCase();

    if (!allowed.includes(extension)) {
      showMessage(
        file.name + ": bu fayl turiga ruxsat yo‘q."
      );
      continue;
    }

    if (file.size > 20 * 1024 * 1024) {
      showMessage(
        file.name + ": fayl 20 MB dan katta."
      );
      continue;
    }

    let filePath = null;

    try {
      filePath =
        `${userId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;

      const { error: uploadError } =
        await supabaseClient.storage
          .from("guide-files")
          .upload(filePath, file, {
            upsert: false,
            contentType: file.type || "application/octet-stream"
          });

      if (uploadError) throw uploadError;

      const { error: insertError } =
        await supabaseClient
          .from("guides")
          .insert({
            user_id: userId,
            title: file.name,
            category: "Boshqa",
            content: "",
            file_path: filePath,
            file_name: file.name,
            file_type: file.type || "application/octet-stream"
          });

      if (insertError) throw insertError;

    } catch (error) {
      if (filePath) {
        await supabaseClient.storage
          .from("guide-files")
          .remove([filePath]);
      }

      console.error(error);
      showMessage(
        file.name + " yuklanmadi: " + error.message
      );
    }
  }

  await loadGuides();
  event.target.value = "";
});


// ======================================================
// QO‘LLANMALARNI KO‘RSATISH
// ======================================================

function renderHomeGuidePreview() {
  const container = $("#homeGuidePreview");
  if (!container) return;

  const guide = guides[0];
  if (!guide) {
    container.innerHTML = `
      <div class="guide-preview-icon"><svg class="ui-icon" viewBox="0 0 24 24"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg></div>
      <div><span>${homeText.guides}</span><strong>${homeText.noGuide}</strong><a href="#guides">${homeText.openGuides} →</a></div>
      <a class="continue-play" href="#guides" aria-label="${homeText.guides}"><svg class="ui-icon" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></a>`;
    return;
  }

  container.innerHTML = `
    <div class="guide-preview-icon"><svg class="ui-icon" viewBox="0 0 24 24"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg></div>
    <div><span>${escapeHTML(guide.category || homeText.guides)}</span><strong>${escapeHTML(guide.title)}</strong><a href="#guides">${homeText.allGuides} →</a></div>
    <a class="continue-play" href="#guides" aria-label="${homeText.guides}"><svg class="ui-icon" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></a>`;
}


function renderGuides() {
  const list = $("#guideList");

  const search = $("#guideSearch").value
    .trim()
    .toLowerCase();

  const filtered = guides.filter(guide => {
    const categoryMatch =
      selectedCategory === "Barchasi" ||
      guide.category === selectedCategory;

    const searchMatch =
      (guide.title || "").toLowerCase().includes(search);

    return categoryMatch && searchMatch;
  });

  list.innerHTML = "";
  renderHomeGuidePreview();

  filtered.forEach(guide => {
    const card = document.createElement("article");
    card.className = "guide-card";

    const isFile = guide.type === "file";

    const description = isFile
      ? "Fayl: " + (guide.fileName || guide.title)
      : (guide.content || "Matn kiritilmagan").slice(0, 100);

    card.innerHTML = `
      <div class="guide-card-top">
        <span class="guide-file-icon">
          ${isFile ? "📎" : "📘"}
        </span>

        <span class="muted small">
          ${isFile ? "Fayl" : "Matn"}
        </span>
      </div>

      <span class="guide-category">
        ${escapeHTML(guide.category)}
      </span>

      <h3>${escapeHTML(guide.title)}</h3>

      <p>${escapeHTML(description)}</p>

      <div class="guide-actions">
        <button
          class="primary-button"
          data-guide-action="open"
          data-id="${escapeHTML(guide.id)}"
          type="button"
        >
          Ochish
        </button>

        ${!isFile ? `
          <button
            class="secondary-button"
            data-guide-action="edit"
            data-id="${escapeHTML(guide.id)}"
            type="button"
          >
            Tahrirlash
          </button>
        ` : ""}

        <button
          class="secondary-button"
          data-guide-action="delete"
          data-id="${escapeHTML(guide.id)}"
          type="button"
        >
          O‘chirish
        </button>
      </div>
    `;

    list.appendChild(card);
  });

  $("#guideCount").textContent = guides.length + " ta";

  $("#emptyGuides").classList.toggle(
    "hidden",
    filtered.length > 0
  );
}

$("#guideSearch").addEventListener("input", renderGuides);


// ======================================================
// QO‘LLANMA KATEGORIYA FILTRI
// ======================================================

$("#categoryList").addEventListener("click", event => {
  const button = event.target.closest(".category-btn");

  if (!button) return;

  selectedCategory = button.dataset.category;

  $("#categoryList")
    .querySelectorAll(".category-btn")
    .forEach(item => {
      item.classList.toggle("selected", item === button);
    });

  renderGuides();
});


// ======================================================
// QO‘LLANMALARNI OCHISH, TAHRIRLASH, O‘CHIRISH
// ======================================================

$("#guideList").addEventListener("click", async event => {
  const button = event.target.closest(
    "button[data-guide-action]"
  );

  if (!button || !currentUser) return;

  const guide = guides.find(
    item => String(item.id) === button.dataset.id
  );

  if (!guide) return;

  const action = button.dataset.guideAction;
  const userId = currentUser.id;

  if (action === "edit") {
    openGuideEditor(guide);
  }

  if (action === "delete") {
    if (!confirm(
      `"${guide.title}" qo‘llanmasini o‘chirmoqchimisiz?`
    )) return;

    try {
      if (guide.filePath) {
        const { error: storageError } =
          await supabaseClient.storage
            .from("guide-files")
            .remove([guide.filePath]);

        if (storageError) throw storageError;
      }

      const { error } = await supabaseClient
        .from("guides")
        .delete()
        .eq("id", guide.id)
        .eq("user_id", userId);

      if (error) throw error;

      await loadGuides();

    } catch (error) {
      console.error(error);
      showMessage("O‘chirishda xatolik: " + error.message);
    }
  }

  if (action === "open") {
    if (guide.type === "file") {
      try {
        const { data, error } =
          await supabaseClient.storage
            .from("guide-files")
            .createSignedUrl(guide.filePath, 600);

        if (error) throw error;

        const newWindow = window.open(
          data.signedUrl,
          "_blank"
        );

        if (!newWindow) {
          showMessage("Brauzer yangi oynani blokladi.");
        }

      } catch (error) {
        console.error(error);
        showMessage(
          "Faylni ochib bo‘lmadi: " + error.message
        );
      }

    } else {
      openGuideViewer(guide);
    }
  }
});


// ======================================================
// MATNLI QO‘LLANMANI KO‘RISH
// ======================================================

function openGuideViewer(guide) {
  const overlay = document.createElement("div");
  overlay.className = "guide-view-overlay";

  overlay.innerHTML = `
    <div class="guide-view-box">
      <div class="guide-view-header">
        <div>
          <span class="guide-category">
            ${escapeHTML(guide.category)}
          </span>
          <h2>${escapeHTML(guide.title)}</h2>
        </div>

        <button class="icon-button close-viewer"
          type="button">✕</button>
      </div>

      <div class="guide-view-content"></div>
    </div>
  `;

  overlay.querySelector(
    ".guide-view-content"
  ).textContent = guide.content || "Matn mavjud emas.";

  document.body.appendChild(overlay);

  overlay.querySelector(".close-viewer")
    .addEventListener("click", () => overlay.remove());

  overlay.addEventListener("click", event => {
    if (event.target === overlay) overlay.remove();
  });
}


function renderResultsInsights() {
  const chart = $("#weeklyResultsChart");
  const subjects = $("#subjectResults");
  if (!chart || !subjects) return;
  const days = Array.from({length: 7}, (_, index) => {
    const date = new Date(); date.setHours(0,0,0,0); date.setDate(date.getDate() - (6-index));
    const key = date.toDateString();
    const dayTasks = tasks.filter(task => task.createdAt && new Date(task.createdAt).toDateString() === key);
    return { label: date.toLocaleDateString("uz-UZ", {weekday:"short"}), total: dayTasks.length, done: dayTasks.filter(task => task.done).length };
  });
  const max = Math.max(1, ...days.map(day => day.total));
  chart.innerHTML = days.map(day => `<div class="weekly-chart-column" title="${day.label}: ${day.done}/${day.total}"><div class="weekly-chart-bars"><i class="weekly-chart-total" style="height:${Math.max(5,day.total/max*100)}%"></i><i class="weekly-chart-done" style="height:${Math.max(day.done ? 5 : 0,day.done/max*100)}%"></i></div><small>${day.label}</small></div>`).join("");
  const doneCount = days.reduce((sum,day)=>sum+day.done,0);
  const trend = $("#weeklyTrend"); if (trend) trend.textContent = `${doneCount} ta bajarildi`;
  const groups = {};
  tasks.forEach(task => { const key = task.subject || "Umumiy"; if(!groups[key]) groups[key]={total:0,done:0}; groups[key].total++; if(task.done) groups[key].done++; });
  const entries = Object.entries(groups).sort((a,b)=>b[1].total-a[1].total);
  subjects.innerHTML = entries.length ? entries.map(([name,value]) => { const pct=Math.round(value.done/value.total*100); return `<div class="subject-result-row"><div><strong>${escapeHTML(name)}</strong><small>${value.done}/${value.total} vazifa</small></div><div class="subject-result-meter"><i style="width:${pct}%"></i></div><b>${pct}%</b></div>`; }).join("") : `<p class="muted small">Fanlar statistikasi vazifalar qo‘shilgach ko‘rinadi.</p>`;
}

// ======================================================
// KALENDAR
// ======================================================

let examDateCloudLoadedFor = null;
let examDateSaveBusy = false;

function paintExamCountdown(saved) {
  const input = $("#examDateInput"), output = $("#examCountdown");
  if (!input || !output) return;
  if (input.value !== saved) input.value = saved;
  if (!saved) { output.innerHTML = `<strong>—</strong><span>Imtihon sanasi belgilanmagan</span>`; return; }
  const target = new Date(`${saved}T00:00:00`); const today = new Date(); today.setHours(0,0,0,0);
  const days = Math.ceil((target-today)/86400000);
  output.innerHTML = days > 0 ? `<strong>${days}</strong><span>kun qoldi</span>` : days === 0 ? `<strong>Bugun!</strong><span>Imtihon kuni</span>` : `<strong>${Math.abs(days)}</strong><span>kun oldin o‘tgan</span>`;
}

async function renderExamCountdown() {
  const input = $("#examDateInput"), output = $("#examCountdown");
  if (!input || !output) return;
  const localKey = `sevened-exam-date-${currentUser?.id || "guest"}`;
  let saved = localStorage.getItem(localKey) || "";
  if (currentUser && supabaseClient && examDateCloudLoadedFor !== currentUser.id) {
    examDateCloudLoadedFor = currentUser.id;
    const { data, error } = await supabaseClient.from("user_exam_dates").select("exam_date").eq("user_id", currentUser.id).maybeSingle();
    if (!error && data?.exam_date) {
      saved = data.exam_date;
      localStorage.setItem(localKey, saved);
    } else if (error) {
      console.warn("Cloud exam date could not be loaded; using local backup:", error);
    }
  }
  paintExamCountdown(saved);
}

$("#saveExamDate")?.addEventListener("click", async () => {
  const value = $("#examDateInput")?.value;
  if (!value) { showMessage("Avval imtihon sanasini tanlang."); return; }
  const selected = new Date(`${value}T00:00:00`);
  const today = new Date(); today.setHours(0,0,0,0);
  if (Number.isNaN(selected.getTime()) || selected < today) { showMessage("Bugungi yoki kelajakdagi sanani tanlang."); return; }
  const button = $("#saveExamDate");
  if (examDateSaveBusy) return;
  examDateSaveBusy = true;
  if (button) { button.disabled = true; button.textContent = "Saqlanmoqda..."; }
  const localKey = `sevened-exam-date-${currentUser?.id || "guest"}`;
  try {
    localStorage.setItem(localKey, value);
    if (currentUser && supabaseClient) {
      const { error } = await supabaseClient.from("user_exam_dates").upsert(
        { user_id: currentUser.id, exam_date: value, updated_at: new Date().toISOString() },
        { onConflict: "user_id" }
      );
      if (error) throw error;
      examDateCloudLoadedFor = currentUser.id;
      showMessage("Imtihon sanasi akkauntingizda saqlandi.");
    } else {
      showMessage("Sana ushbu qurilmada saqlandi. Bulutda saqlash uchun tizimga kiring.");
    }
    paintExamCountdown(value);
  } catch (error) {
    console.error("Exam date save failed:", error);
    showMessage("Bulutda saqlash amalga oshmadi. Sana qurilmangizda zaxira sifatida saqlandi.");
    paintExamCountdown(value);
  } finally {
    examDateSaveBusy = false;
    if (button) { button.disabled = false; button.textContent = "Saqlash"; }
  }
});

function renderCalendar() {
  renderExamCountdown();
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();

  $("#calendarTitle").textContent =
    calendarDate.toLocaleDateString("uz-UZ", {
      month: "long",
      year: "numeric"
    });

  const grid = $("#calendarGrid");
  grid.innerHTML = "";

  const weekdays = [
    "Du", "Se", "Cho", "Pa", "Ju", "Sha", "Ya"
  ];

  weekdays.forEach(day => {
    const cell = document.createElement("div");
    cell.className = "calendar-cell weekday";
    cell.textContent = day;
    grid.appendChild(cell);
  });

  const firstDay = new Date(year, month, 1).getDay();
  const offset = (firstDay + 6) % 7;

  const daysInMonth =
    new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < offset; i++) {
    const blank = document.createElement("div");
    blank.className = "calendar-cell";
    blank.style.visibility = "hidden";
    grid.appendChild(blank);
  }

  const now = new Date();

  for (let day = 1; day <= daysInMonth; day++) {
    const cell = document.createElement("div");
    cell.className = "calendar-cell";
    cell.textContent = day;

    if (
      day === now.getDate() &&
      month === now.getMonth() &&
      year === now.getFullYear()
    ) {
      cell.classList.add("today");
    }

    grid.appendChild(cell);
  }
}

$("#previousMonth").addEventListener("click", () => {
  calendarDate.setMonth(calendarDate.getMonth() - 1);
  renderCalendar();
});

$("#nextMonth").addEventListener("click", () => {
  calendarDate.setMonth(calendarDate.getMonth() + 1);
  renderCalendar();
});


// ======================================================
// YORUG‘ / QORONG‘I REJIM
// ======================================================

(function initTheme() {
  const controls = [
    "#themeToggle",
    "#settingsThemeToggle"
  ]
    .map(selector => document.querySelector(selector))
    .filter(Boolean);

  let savedTheme = "light";

  try {
    savedTheme =
      localStorage.getItem("sevened-theme-reference") || "light";
  } catch (error) {
    console.warn("Theme storage unavailable.", error);
  }

  if (savedTheme !== "dark" && savedTheme !== "light") {
    savedTheme = "light";
  }

  document.documentElement.dataset.theme = savedTheme;

  function updateThemeControls() {
    const isDark =
      document.documentElement.dataset.theme === "dark";

    controls.forEach(control => {
      if (control.id === "themeToggle") {
        control.setAttribute(
          "aria-label",
          isDark
            ? "Yorug‘ rejimga o‘tish"
            : "Qorong‘i rejimga o‘tish"
        );

        control.title = isDark
          ? "Yorug‘ rejim"
          : "Qorong‘i rejim";

      } else {
        control.textContent = isDark
          ? "Yorug‘ rejimga o‘tish"
          : "Qorong‘i rejimga o‘tish";
      }
    });
  }

  function toggleTheme() {
    const next =
      document.documentElement.dataset.theme === "dark"
        ? "light"
        : "dark";

    document.documentElement.dataset.theme = next;

    try {
      localStorage.setItem(
        "sevened-theme-reference",
        next
      );
    } catch (error) {
      console.warn("Could not save theme preference.", error);
    }

    updateThemeControls();
  }

  controls.forEach(control => {
    control.addEventListener("click", toggleTheme);
  });

  updateThemeControls();
})();


// ======================================================
// BILDIRISHNOMALAR
// ======================================================

(function initNotifications() {
  const toggle = $("#notificationToggle");
  const popover = $("#notificationPopover");
  const dot = $("#notificationDot");
  const markRead = $("#markNotificationsRead");

  if (!toggle || !popover) return;

  function closePopover() {
    popover.classList.add("hidden");
    toggle.setAttribute("aria-expanded", "false");
  }

  toggle.addEventListener("click", event => {
    event.stopPropagation();

    const willOpen =
      popover.classList.contains("hidden");

    popover.classList.toggle("hidden", !willOpen);

    toggle.setAttribute(
      "aria-expanded",
      String(willOpen)
    );
  });

  popover.addEventListener("click", event => {
    event.stopPropagation();
  });

  document.addEventListener("click", closePopover);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closePopover();
  });

  if (markRead) {
    markRead.addEventListener("click", () => {
      if (dot) dot.classList.add("hidden");
      closePopover();
    });
  }
})();


// ======================================================
// GLOBAL QIDIRUV VA YANGILIK KATEGORIYALARI
// ======================================================

(function initNewsSearchAndFilters() {
  const search = $("#globalSearch");
  const filters = $("#newsFilters");
  const grid = $("#newsGrid");
  const feature = $(".news-feature");
  const empty = $("#newsNoResults");

  if (!grid) return;

  let activeCategory = "Barchasi";

  function applyFilters() {
    const query = (search?.value || "")
      .trim()
      .toLocaleLowerCase("uz");

    let visibleCount = 0;

    grid.querySelectorAll(".news-card").forEach(card => {
      const category = card.dataset.newsCategory || "";

      const content = [
        card.dataset.newsSearch || "",
        card.textContent || ""
      ].join(" ").toLocaleLowerCase("uz");

      const categoryMatch =
        activeCategory === "Barchasi" ||
        category === activeCategory;

      const searchMatch =
        !query || content.includes(query);

      const visible = categoryMatch && searchMatch;

      card.hidden = !visible;

      if (visible) visibleCount++;
    });

    let featureVisible = false;

    if (feature) {
      const category = feature.dataset.newsCategory || "";

      const content = [
        feature.dataset.newsSearch || "",
        feature.textContent || ""
      ].join(" ").toLocaleLowerCase("uz");

      featureVisible =
        (activeCategory === "Barchasi" ||
          category === activeCategory) &&
        (!query || content.includes(query));

      feature.hidden = !featureVisible;
    }

    if (empty) {
      empty.classList.toggle(
        "hidden",
        visibleCount > 0 || featureVisible
      );
    }
  }

  if (filters) {
    filters.addEventListener("click", event => {
      const button = event.target.closest(
        "[data-news-category]"
      );

      if (!button) return;

      activeCategory =
        button.dataset.newsCategory || "Barchasi";

      filters
        .querySelectorAll("[data-news-category]")
        .forEach(item => {
          item.classList.toggle("selected", item === button);
        });

      applyFilters();
    });
  }

  if (search) {
    search.addEventListener("input", applyFilters);

    search.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        search.value = "";
        applyFilters();
        search.blur();
      }

      if (event.key === "Enter") {
        event.preventDefault();

        const newsLink =
          document.querySelector('.menu-item[href="#news"]');

        if (newsLink) newsLink.click();

        applyFilters();
      }
    });

    document.addEventListener("keydown", event => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        search.focus();
      }
    });
  }

  applyFilters();
})();


// ======================================================
// MENYU — FAQAT TANLANGAN SAHIFANI KO‘RSATISH
// ======================================================

function showPage(pageId, updateHash = true) {
  // All navigable sections must be direct children of the main content area.
  // Settings and Help were accidentally left outside <main> in V7.0.
  const sections = Array.from(
    document.querySelectorAll("main > .section[id]")
  );

  const target =
    sections.find(section => section.id === pageId) ||
    sections.find(section => section.id === "dashboard");

  if (!target) return;

  sections.forEach(section => {
    const isActive = section === target;

    section.classList.toggle("page-visible", isActive);
    section.classList.toggle("page-hidden", !isActive);

    section.setAttribute(
      "aria-hidden",
      String(!isActive)
    );
  });

  document.querySelectorAll(".menu-item").forEach(link => {
    const isActive =
      link.getAttribute("href") === "#" + target.id;

    link.classList.toggle("active", isActive);

    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  if (
    updateHash &&
    window.location.hash !== "#" + target.id
  ) {
    history.replaceState(null, "", "#" + target.id);
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  // The 3D canvas lives inside a hidden section at startup; initialize it only after it becomes visible.
  if (target.id === "inventory") {
    requestAnimationFrame(() => window.SEVENED3DAvatar?.refresh());
  }
  if (target.id === "store" && currentUser) loadStoreProducts();
  if (target.id === "purchases" && currentUser) loadMyStoreOrders();
}

function bindPageNavigation() {
  document.querySelectorAll(
    '.menu-item[href^="#"], .quick-action[href^="#"]'
  ).forEach(link => {
    link.addEventListener("click", event => {
      const pageId = link.getAttribute("href").slice(1);

      if (!$("#" + CSS.escape(pageId))) return;

      event.preventDefault();
      showPage(pageId);
    });
  });

  window.addEventListener("hashchange", () => {
    showPage(
      window.location.hash.slice(1) || "dashboard",
      false
    );
  });

  showPage(
    window.location.hash.slice(1) || "dashboard",
    false
  );
}

bindPageNavigation();
bindProfileTriggers();


// ======================================================
// MA’LUMOTLARNI EKSPORT QILISH
// ======================================================

$("#exportData").addEventListener("click", () => {
  const data = {
    tasks,
    guides,
    exportedAt: new Date().toISOString()
  };

  const blob = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = "sevened-data.json";
  link.click();

  URL.revokeObjectURL(url);
});


// ======================================================
// DASTURNI ISHGA TUSHIRISH
// ======================================================

async function initializeApp() {
  setTodayDate();
  initializeStoreUI();

  renderTasks();
  renderGuides();
  renderCalendar();

  await checkExistingSession();
  await loadStoreProducts();
  await loadMyStoreOrders();
  await handleStorePaymentReturn();
}

// SEVENED ACADEMY LAW — initialization is started after all feature modules load.

// ======================================================
// TIL TANLASH — UZB / ENG / RUS (BOSH SAHIFA + YUQORI PANEL)
// ======================================================
const languageSelect = $("#languageSelect");
const translations = {
  uz: {
    search: "Yangiliklar, qonunlar, tashkilotlar bo‘yicha qidirish...", searchLabel: "Sayt bo‘ylab qidirish", language: "Tilni tanlash",
    notifications: "Bildirishnomalar", markRead: "O‘qildi", legalNews: "Huquqiy yangiliklar", newsNotice: "Yangi maqolalar va muhim o‘zgarishlarni shu bo‘limdan kuzating.", guides: "Qo‘llanmalar", guideNotice: "Yangi o‘quv materiallari e’lon qilinganda shu yerda ko‘rinadi.",
    welcome: "Assalomu alaykum!", welcomeText: "Bugun bilimlaringizni yanada oshirish vaqti.", tasksButton: "Vazifalarni ko‘rish", guidesButton: "Qo‘llanmalar", total: "Jami vazifalar", completed: "Bajarilgan", pending: "Kutilayotgan", rate: "Bajarilish darajasi",
    todayTasks: "Bugungi vazifalar", all: "Barchasini ko‘rish", emptyTasks: "Vazifalaringiz shu yerda ko‘rinadi.", continue: "O‘qishni davom ettirish", lastGuides: "Oxirgi qo‘llanmalar", viewGuides: "Qo‘llanmalarni ko‘rib chiqing", allGuides: "Barcha qo‘llanmalar", activity: "O‘quv faolligi", overall: "Umumiy", taskCompletion: "Vazifalar bajarilishi", latestNews: "So‘nggi huquqiy yangiliklar", newsTitle: "Huquqiy yangiliklar bilan tanishing", newsDesc: "Qonunchilik, sud-huquq va xalqaro yangiliklar", quick: "Tezkor havolalar", tests: "Testlar", calendar: "Kalendar", buy: "Xarid qilish",
    taskDone: "Bajarildi", taskInProgress: "Jarayonda", noGuide: "Hozircha qo‘llanma qo‘shilmagan", openGuides: "Qo‘llanmalar bo‘limini ochish", weekdays: ["Du","Se","Ch","Pa","Ju","Sha","Ya"],
    nav: ["Bosh sahifa", "Uy vazifasi", "Qo‘llanmalar", "Natijalar", "Kalendar", "Do‘kon", "Mening xaridlarim", "Huquqiy yangiliklar", "Sozlamalar", "Yordam"], mainMenu: "ASOSIY MENYU", moreMenu: "BOSHQA",
    assistantTitle: "SEVI — shaxsiy AI yordamchi", assistantSubtitle: "SEVENED aqlli yordamchisi", animalTab: "Hayvonlar", clothesTab: "Kiyimlar", helpTab: "Yordam", animalIntro: "O‘zingizga yoqqan yordamchini tanlang. Xarid qilingan hayvon sizda doimiy qoladi.", clothesTitle: "Kiyimlar va aksessuarlar", clothesText: "Buyumlarni ko‘rish va qahramoningizni bezatish uchun Inventar bo‘limiga o‘ting.", openInventory: "Inventarni ochish", helpIntro: "Salom! Men SEVI — SEVENED’ning shaxsiy AI yordamchisiman. Savollaringizga javob beraman va platformada yordam beraman.", helpNote: "Erkin AI suhbati va ovozli boshqaruv mavjud.", tasksHelp: "Vazifalarim", guidesHelp: "Qo‘llanmalar", resultsHelp: "Natijalar", helpHelp: "Yordam", selected: "Tanlangan", owned: "Sotib olingan", choose: "Tanlash", buyAnimal: "Sotib olish", animalPrice: "1 000 so‘m", free: "Bepul", adminFree: "Admin uchun bepul", paymentPending: "To‘lov holati tekshirilmoqda…", paymentSuccess: "To‘lov tasdiqlandi! Hayvon profilingizga qo‘shildi.", paymentFailed: "To‘lov yakunlanmadi. Hayvon ochilmadi.", paymentStillPending: "To‘lov hali tasdiqlanmadi. Birozdan keyin yana tekshiring.", signInRequired: "Hayvonni saqlash uchun profilingizga kiring.", schemaMissing: "Hayvon tanlovini profilga saqlash uchun Supabase migratsiyasini ishga tushiring.", saveAnimalError: "Tanlovni saqlab bo‘lmadi. Supabase sozlamalarini tekshiring.", paymentSetup: "Pullik hayvonlarni ochish uchun Payme merchant ma’lumotlari va server funksiyasini sozlash kerak. To‘lov tasdiqlanmaguncha hayvon ochilmaydi.", paymentError: "To‘lov sahifasini yaratib bo‘lmadi. Payme sozlamalarini tekshiring.", animalNames: {penguin:"Pingvin", panda:"Panda", eagle:"Burgut", cat:"Mushuk", human:"Odam avatar"}
  },
  en: {
    search: "Search news, laws and organizations...", searchLabel: "Search the website", language: "Choose language",
    notifications: "Notifications", markRead: "Mark as read", legalNews: "Legal news", newsNotice: "Follow new articles and important updates in this section.", guides: "Study guides", guideNotice: "New learning materials will appear here.",
    welcome: "Welcome!", welcomeText: "It’s time to expand your knowledge today.", tasksButton: "View assignments", guidesButton: "Study guides", total: "Total assignments", completed: "Completed", pending: "Pending", rate: "Completion rate",
    todayTasks: "Today’s assignments", all: "View all", emptyTasks: "Your assignments will appear here.", continue: "Continue learning", lastGuides: "Recent guides", viewGuides: "Explore your guides", allGuides: "All study guides", activity: "Learning activity", overall: "Overall", taskCompletion: "Assignment completion", latestNews: "Latest legal news", newsTitle: "Explore legal news", newsDesc: "Legislation, courts and international updates", quick: "Quick links", tests: "Tests", calendar: "Calendar", buy: "Shop",
    taskDone: "Completed", taskInProgress: "In progress", noGuide: "No study guide added yet", openGuides: "Open study guides", weekdays: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
    nav: ["Home", "Assignments", "Study guides", "Results", "Calendar", "Store", "My purchases", "Inventory", "Legal news", "Settings", "Help"], mainMenu: "MAIN MENU", moreMenu: "MORE",
    assistantTitle: "SEVI — personal AI assistant", assistantSubtitle: "Your SEVENED intelligent companion", animalTab: "Animals", clothesTab: "Outfits", helpTab: "Help", animalIntro: "Choose your companion. Purchased animals stay unlocked on your account.", clothesTitle: "Clothes and accessories", clothesText: "Open Inventory to browse items and customize your companion.", openInventory: "Open inventory", helpIntro: "Hi! I’m SEVI, SEVENED’s personal AI assistant. Ask me anything or get help around the platform.", helpNote: "Free-form AI chat and voice control are available.", tasksHelp: "Assignments", guidesHelp: "Study guides", resultsHelp: "Results", helpHelp: "Help", selected: "Selected", owned: "Owned", choose: "Select", buyAnimal: "Purchase", animalPrice: "UZS 1,000", free: "Free", adminFree: "Free for admin", paymentPending: "Checking payment status…", paymentSuccess: "Payment confirmed! The animal has been added to your account.", paymentFailed: "Payment was not completed. The animal remains locked.", paymentStillPending: "Payment is not confirmed yet. Please check again shortly.", signInRequired: "Sign in to save your companion.", schemaMissing: "Run the Supabase migration to save companion choices to your profile.", saveAnimalError: "Could not save your choice. Check your Supabase setup.", paymentSetup: "Paid companions require Payme merchant credentials and the server function. The animal stays locked until payment is verified.", paymentError: "Could not create the checkout page. Check Payme settings.", animalNames: {penguin:"Penguin", panda:"Panda", eagle:"Eagle", cat:"Cat", human:"Human avatar"}
  },
  ru: {
    search: "Поиск новостей, законов и организаций...", searchLabel: "Поиск по сайту", language: "Выбрать язык",
    notifications: "Уведомления", markRead: "Отметить как прочитанное", legalNews: "Правовые новости", newsNotice: "Следите за новыми статьями и важными изменениями в этом разделе.", guides: "Учебные материалы", guideNotice: "Новые учебные материалы будут появляться здесь.",
    welcome: "Добро пожаловать!", welcomeText: "Сегодня самое время расширить свои знания.", tasksButton: "Мои задания", guidesButton: "Материалы", total: "Всего заданий", completed: "Выполнено", pending: "Ожидают", rate: "Процент выполнения",
    todayTasks: "Задания на сегодня", all: "Посмотреть все", emptyTasks: "Здесь будут отображаться ваши задания.", continue: "Продолжить обучение", lastGuides: "Последние материалы", viewGuides: "Открыть материалы", allGuides: "Все материалы", activity: "Учебная активность", overall: "Всего", taskCompletion: "Выполнение заданий", latestNews: "Последние правовые новости", newsTitle: "Читайте правовые новости", newsDesc: "Законодательство, суды и международные новости", quick: "Быстрые ссылки", tests: "Тесты", calendar: "Календарь", buy: "Покупки",
    taskDone: "Выполнено", taskInProgress: "В процессе", noGuide: "Учебные материалы пока не добавлены", openGuides: "Открыть учебные материалы", weekdays: ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"],
    nav: ["Главная", "Задания", "Учебные материалы", "Результаты", "Календарь", "Магазин", "Мои покупки", "Инвентарь", "Правовые новости", "Настройки", "Помощь"], mainMenu: "ГЛАВНОЕ МЕНЮ", moreMenu: "ДРУГОЕ",
    assistantTitle: "SEVI — личный AI-помощник", assistantSubtitle: "Умный помощник SEVENED", animalTab: "Животные", clothesTab: "Одежда", helpTab: "Помощь", animalIntro: "Выберите помощника. Купленные животные навсегда останутся в вашем аккаунте.", clothesTitle: "Одежда и аксессуары", clothesText: "Откройте инвентарь, чтобы просмотреть предметы и настроить помощника.", openInventory: "Открыть инвентарь", helpIntro: "Привет! Я SEVI — личный AI-помощник SEVENED. Задавайте вопросы, и я помогу с платформой.", helpNote: "Доступны свободный AI-чат и голосовое управление.", tasksHelp: "Задания", guidesHelp: "Материалы", resultsHelp: "Результаты", helpHelp: "Помощь", selected: "Выбрано", owned: "Куплено", choose: "Выбрать", buyAnimal: "Купить", animalPrice: "1 000 сум", free: "Бесплатно", adminFree: "Бесплатно для администратора", paymentPending: "Проверяем статус оплаты…", paymentSuccess: "Оплата подтверждена! Животное добавлено в ваш профиль.", paymentFailed: "Оплата не завершена. Животное осталось закрытым.", paymentStillPending: "Оплата ещё не подтверждена. Проверьте немного позже.", signInRequired: "Войдите в профиль, чтобы сохранить помощника.", schemaMissing: "Запустите миграцию Supabase, чтобы сохранять выбор помощника в профиле.", saveAnimalError: "Не удалось сохранить выбор. Проверьте настройки Supabase.", paymentSetup: "Для платных животных нужны данные продавца Payme и серверная функция. Животное останется закрытым до подтверждения оплаты.", paymentError: "Не удалось создать страницу оплаты. Проверьте настройки Payme.", animalNames: {penguin:"Пингвин", panda:"Панда", eagle:"Орёл", cat:"Кот", human:"Человек"}
  },
  tr: {
    search: "Haberler, yasalar ve kurumlarda ara...", searchLabel: "Sitede ara", language: "Dil seçin",
    notifications: "Bildirimler", markRead: "Okundu olarak işaretle", legalNews: "Hukuk haberleri", newsNotice: "Yeni makaleleri ve önemli değişiklikleri bu bölümden takip edin.", guides: "Ders materyalleri", guideNotice: "Yeni öğrenme materyalleri burada görünecek.",
    welcome: "Merhaba!", welcomeText: "Bugün bilginizi geliştirme zamanı.", tasksButton: "Görevleri gör", guidesButton: "Ders materyalleri", total: "Toplam görev", completed: "Tamamlandı", pending: "Bekliyor", rate: "Tamamlanma oranı",
    todayTasks: "Bugünün görevleri", all: "Tümünü gör", emptyTasks: "Görevleriniz burada görünecek.", continue: "Öğrenmeye devam et", lastGuides: "Son materyaller", viewGuides: "Materyalleri incele", allGuides: "Tüm materyaller", activity: "Öğrenme etkinliği", overall: "Genel", taskCompletion: "Görev tamamlama", latestNews: "Son hukuk haberleri", newsTitle: "Hukuk haberlerini keşfedin", newsDesc: "Mevzuat, mahkemeler ve uluslararası haberler", quick: "Hızlı bağlantılar", tests: "Testler", calendar: "Takvim", buy: "Satın al",
    taskDone: "Tamamlandı", taskInProgress: "Devam ediyor", noGuide: "Henüz materyal eklenmedi", openGuides: "Ders materyallerini aç", weekdays: ["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"],
    nav: ["Ana sayfa", "Ödevler", "Ders materyalleri", "Sonuçlar", "Takvim", "Mağaza", "Satın aldıklarım", "Envanter", "Hukuk haberleri", "Ayarlar", "Yardım"], mainMenu: "ANA MENÜ", moreMenu: "DİĞER",
    assistantTitle: "SEVI — kişisel AI asistanı", assistantSubtitle: "SEVENED akıllı yardımcısı", animalTab: "Hayvanlar", clothesTab: "Kıyafetler", helpTab: "Yardım", animalIntro: "Size uygun yardımcınızı seçin. Satın aldığınız hayvan hesabınızda kalıcı olarak açık kalır.", clothesTitle: "Kıyafetler ve aksesuarlar", clothesText: "Eşyaları görmek ve yardımcınızı özelleştirmek için Envanter bölümünü açın.", openInventory: "Envanteri aç", helpIntro: "Merhaba! Ben SEVI, SEVENED’in kişisel AI asistanıyım. Sorularınızı yanıtlar ve platformda yardımcı olurum.", helpNote: "Serbest AI sohbeti ve sesli kontrol kullanılabilir.", tasksHelp: "Ödevlerim", guidesHelp: "Materyaller", resultsHelp: "Sonuçlar", helpHelp: "Yardım", selected: "Seçildi", owned: "Satın alındı", choose: "Seç", buyAnimal: "1.000 som karşılığında aç", animalPrice: "1.000 som", free: "Ücretsiz", adminFree: "Yönetici için ücretsiz", paymentPending: "Ödeme durumu kontrol ediliyor…", paymentSuccess: "Ödeme onaylandı! Hayvan hesabınıza eklendi.", paymentFailed: "Ödeme tamamlanmadı. Hayvan kilitli kaldı.", paymentStillPending: "Ödeme henüz onaylanmadı. Lütfen biraz sonra tekrar kontrol edin.", signInRequired: "Yardımcınızı kaydetmek için giriş yapın.", schemaMissing: "Yardımcı seçimini profilinize kaydetmek için Supabase geçişini çalıştırın.", saveAnimalError: "Seçiminiz kaydedilemedi. Supabase ayarlarını kontrol edin.", paymentSetup: "Ücretli hayvanları açmak için Payme işyeri bilgileri ve sunucu işlevi gerekir. Ödeme doğrulanana kadar hayvan kilitli kalır.", paymentError: "Ödeme sayfası oluşturulamadı. Payme ayarlarını kontrol edin.", animalNames: {penguin:"Penguen", panda:"Panda", eagle:"Kartal", cat:"Kedi", human:"İnsan avatarı"}
  }
};
function applyLanguage(language) {
  const lang = translations[language] ? language : "uz";
  const t = translations[lang];
  activeLanguage = lang;
  homeText = t;
  document.documentElement.lang = lang === "uz" ? "uz-Latn" : lang;
  const set = (selector, value) => { const el = $(selector); if (el) el.textContent = value; };
  const setHeading = (selector, value) => {
    const el = $(selector); if (!el) return;
    const icon = el.querySelector(".heading-icon");
    el.replaceChildren(); if (icon) el.appendChild(icon);
    el.appendChild(document.createTextNode(" " + value));
  };
  const search = $("#globalSearch");
  if (search) { search.placeholder = t.search; search.setAttribute("aria-label", t.searchLabel); }
  const picker = $(".language-picker"); if (picker) picker.setAttribute("aria-label", t.language);
  const navLabelsByPage = {
    uz: {
      dashboard:"Bosh sahifa", tasks:"Uy vazifasi", guides:"Qo‘llanmalar", results:"Natijalar",
      calendar:"Kalendar", store:"Do‘kon", purchases:"Mening xaridlarim",
      news:"Huquqiy yangiliklar", settings:"Sozlamalar", help:"Yordam"
    },
    en: {
      dashboard:"Home", tasks:"Assignments", guides:"Study guides", results:"Results",
      calendar:"Calendar", store:"Store", purchases:"My purchases",
      news:"Legal news", settings:"Settings", help:"Help"
    },
    ru: {
      dashboard:"Главная", tasks:"Задания", guides:"Материалы", results:"Результаты",
      calendar:"Календарь", store:"Магазин", purchases:"Мои покупки",
      news:"Правовые новости", settings:"Настройки", help:"Помощь"
    },
    tr: {
      dashboard:"Ana sayfa", tasks:"Görevler", guides:"Rehberler", results:"Sonuçlar",
      calendar:"Takvim", store:"Mağaza", purchases:"Satın aldıklarım",
      news:"Hukuk haberleri", settings:"Ayarlar", help:"Yardım"
    }
  };
  $$(".menu-item").forEach(item => {
    const pageId = (item.getAttribute("href") || "").slice(1);
    const label = item.querySelector("span:last-child");
    const translated = navLabelsByPage[lang]?.[pageId];
    if (label && translated) label.textContent = translated;
  });
  const sidebarLabels = $$(".sidebar-label");
  if (sidebarLabels[0]) sidebarLabels[0].textContent = t.mainMenu;
  if (sidebarLabels[1]) sidebarLabels[1].textContent = t.moreMenu;
  set(".notification-heading strong", t.notifications); set("#markNotificationsRead", t.markRead);
  const ni = $(".notification-item:nth-of-type(1) strong"); if (ni) ni.textContent = t.legalNews;
  const np = $(".notification-item:nth-of-type(1) p"); if (np) np.textContent = t.newsNotice;
  const gi = $(".notification-item:nth-of-type(2) strong"); if (gi) gi.textContent = t.guides;
  const gp = $(".notification-item:nth-of-type(2) p"); if (gp) gp.textContent = t.guideNotice;
  const welcome = $("#welcomeTitle");
  if (welcome) {
    const name = $("#welcomeName")?.textContent || "";
    welcome.replaceChildren(document.createTextNode(t.welcome + " "));
    if (name) { const span = document.createElement("span"); span.id = "welcomeName"; span.textContent = name; welcome.appendChild(span); }
  }
  const welcomeText = $(".welcome-copy > p:not(.welcome-kicker)"); if (welcomeText) welcomeText.textContent = t.welcomeText;
  const primary = $(".welcome-primary"); if (primary) primary.innerHTML = '<span class="button-icon" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24"><path d="m8 5 11 7-11 7z"/></svg></span>' + t.tasksButton;
  const secondary = $(".welcome-secondary"); if (secondary) secondary.innerHTML = '<span class="button-icon" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg></span>' + t.guidesButton;
  const statLabels = $$(".home-stat-card > div > span");
  [t.total,t.completed,t.pending,t.rate].forEach((v,i)=>{ if(statLabels[i]) statLabels[i].textContent=v; });
  setHeading(".home-tasks-panel .home-panel-heading h2", t.todayTasks);
  set(".home-tasks-panel .home-panel-heading a", t.all + " →");
  const empty = $(".home-empty-state"); if (empty) empty.textContent = t.emptyTasks;
  setHeading(".continue-panel .home-panel-heading h2", t.continue);
  const guide = $("#homeGuidePreview");
  if (guide) {
    const spans=guide.querySelectorAll("span"); if(spans[0]) spans[0].textContent=t.lastGuides;
    const strong=guide.querySelector("strong"); if(strong && !guides.length) strong.textContent=t.noGuide;
    const a=guide.querySelector("div a"); if(a) a.textContent=(guides.length ? t.allGuides : t.openGuides)+" →";
  }
  setHeading(".weekly-panel .home-panel-heading h2", t.activity); set(".home-period-label", t.overall); set(".weekly-summary span", t.taskCompletion);
  $$(".weekly-bars i").forEach((el,i)=>{ if(t.weekdays[i]) el.textContent=t.weekdays[i]; });
  setHeading(".home-news-panel .home-panel-heading h2", t.latestNews);
  set(".home-news-panel .home-panel-heading a", t.all + " →");
  set(".home-news-copy strong", t.newsTitle); set(".home-news-copy small", t.newsDesc);
  setHeading(".quick-panel .home-panel-heading h2", t.quick);
  const quick=$$(".quick-links strong"); [t.tests,t.guides,t.calendar,t.buy].forEach((v,i)=>{if(quick[i])quick[i].textContent=v;});
  if (languageSelect) languageSelect.value = lang;
  localStorage.setItem("sevened-language", lang);
  // Re-render dynamic previews so their labels follow the selected language.
  renderHomeTaskPreview(); renderHomeGuidePreview();
  refreshAssistantCopy();
  applyInventoryLanguage();
  applyProfileLanguage();
  applyStoreLanguage();
}

// ======================================================
// SEVENED ASSISTANT — ANIMAL STORE + PROFILE PERSISTENCE
// ======================================================
const assistantUiStrings = {
  uz: {chooseTitle:"O‘zingizga yordamchi qahramon tanlang",chooseText:"Birinchi tanlovingiz bepul. Keyinchalik boshqa qahramonga o‘tish uchun uni alohida ochishingiz mumkin.",chooseFoot:"Tanlov profilingizga saqlanadi va qayta so‘ralmaydi.",freeFirst:"BIRINCHI TANLOV — BEPUL",selected:"Tanlangan",owned:"Sizda bor",locked:"Qulflangan",choose:"Tanlash",buy:"Sotib olish",manageIntro:"Qahramoningizni tanlang. Qulflangan qahramonlarni narxi bo‘yicha ochishingiz mumkin.",saved:"Yordamchi tanlandi va profilingizga saqlandi.",already:"Birinchi tanlov allaqachon bajarilgan. Keyingi qahramonlarni alohida oching.",chooseError:"Tanlovni saqlab bo‘lmadi. Internet yoki Supabase sozlamalarini tekshiring.",hide:"Yashirish",manage:"Qahramon",back:"← Yordamga qaytish",voicePlaceholder:"Xabar yozing yoki “Hey SEVI” deb chaqiring…",volume:"Ovoz",speed:"Tezlik",micDenied:"Mikrofon ruxsati berilmadi. Brauzer sozlamalarini tekshiring.",stopped:"Ovoz to‘xtatildi.",handsfreeStart:"SEVI chaqiruvini yoqish",handsfreeStop:"SEVI ni o‘chirish",handsfreeListening:"SEVI faollashdi. “Hey SEVI” yoki “SEVI” deb chaqiring. Men sahifa ochiq paytda tinglayman.",handsfreeOff:"SEVI chaqiruvi o‘chirildi.",wakeWaiting:"“Hey SEVI” deb chaqiring.",wakeAcknowledged:"Ha, eshitaman. Nima yordam kerak?",wakeUnsupported:"Bu brauzer SEVI chaqiruvini qo‘llab-quvvatlamaydi. Matn orqali yozishingiz mumkin.",send:"Yuborish",speak:"🔊 Tinglash",voiceOn:"Ovozli javoblar",voiceNote:"SEVI chaqiruvini bir marta yoqing. Keyin “Hey SEVI” yoki “SEVI” deb murojaat qiling. Tinglash paytida brauzer mikrofondan foydalanish indikatorini ko‘rsatadi; ayrim brauzerlar ovozni tashqi xizmatda taniydi.",micUnsupported:"Bu brauzerda ovozni matnga aylantirish qo‘llab-quvvatlanmaydi. Matnni qo‘lda kiriting.",listening:"Tinglayapman… gapiring.",heard:"Ovoz matnga aylantirildi. Buyruqni bajarish tugmasini bosing.",emptyVoice:"Avval buyruq ayting yoki matn kiriting.",unknownVoice:"Bu so‘rovni tushunmadim. Savolingizni boshqacha ifodalab ko‘ring.",openedTasks:"Vazifalar bo‘limini ochdim.",openedGuides:"Qo‘llanmalar bo‘limini ochdim.",openedResults:"Natijalar bo‘limini ochdim.",openedHelp:"Yordam bo‘limini ochdim.",openedDashboard:"Bosh sahifani ochdim.",openedCalendar:"Taqvim bo‘limini ochdim.",openedNews:"Yangiliklar bo‘limini ochdim.",openedStore:"Do‘kon bo‘limini ochdim.",openedPurchases:"Xaridlar bo‘limini ochdim.",openedSettings:"Sozlamalarni ochdim.",speechUnsupported:"Bu qurilmada ovozli o‘qish mavjud emas."},
  en: {chooseTitle:"Choose your personal companion",chooseText:"Your first choice is free. To switch to another character later, you can unlock it separately.",chooseFoot:"Your choice is saved to your account and will not be asked again.",freeFirst:"FIRST CHOICE — FREE",selected:"Selected",owned:"Owned",locked:"Locked",choose:"Choose",buy:"Purchase",manageIntro:"Choose your companion. Locked characters can be unlocked at the listed price.",saved:"Your companion has been saved to your profile.",already:"Your first choice is already complete. Unlock other characters separately.",chooseError:"Could not save your choice. Check your connection or Supabase settings.",hide:"Hide",manage:"Characters",back:"← Back to help",voicePlaceholder:"Type a message or say “Hey SEVI”…",volume:"Volume",speed:"Speed",micDenied:"Microphone permission was denied. Check your browser settings.",stopped:"Voice stopped.",handsfreeStart:"Enable SEVI wake word",handsfreeStop:"Turn SEVI off",handsfreeListening:"SEVI is active. Say “Hey SEVI” or “SEVI” while this page is open.",handsfreeOff:"SEVI wake word is off.",wakeWaiting:"Say “Hey SEVI” to wake me.",wakeAcknowledged:"I’m listening. How can I help?",wakeUnsupported:"This browser does not support SEVI wake-word listening. You can type instead.",send:"Send",speak:"🔊 Listen",voiceOn:"Voice replies",voiceNote:"Enable SEVI once, then say “Hey SEVI” or “SEVI”. The browser shows its microphone-use indicator; some browsers process speech through an external service.",micUnsupported:"Speech recognition is not supported in this browser. You can type instead.",listening:"Listening… speak now.",heard:"Speech transcribed. Press Run to execute the command.",emptyVoice:"Say a command or enter text first.",unknownVoice:"I could not understand that request. Please rephrase it.",openedTasks:"Opening Assignments.",openedGuides:"Opening Guides.",openedResults:"Opening Results.",openedHelp:"Opening Help.",openedDashboard:"Opening the Home page.",openedCalendar:"Opening Calendar.",openedNews:"Opening News.",openedStore:"Opening the Store.",openedPurchases:"Opening Purchases.",openedSettings:"Opening Settings.",speechUnsupported:"Text-to-speech is not available on this device."},
  ru: {chooseTitle:"Выберите личного помощника",chooseText:"Первый выбор бесплатный. Чтобы позже сменить персонажа, его можно открыть отдельно.",chooseFoot:"Выбор сохранится в профиле, повторно выбирать не придётся.",freeFirst:"ПЕРВЫЙ ВЫБОР — БЕСПЛАТНО",selected:"Выбрано",owned:"Доступен",locked:"Закрыт",choose:"Выбрать",buy:"Купить",manageIntro:"Выберите помощника. Закрытых персонажей можно открыть за указанную цену.",saved:"Помощник сохранён в вашем профиле.",already:"Первый выбор уже сделан. Остальных персонажей можно открыть отдельно.",chooseError:"Не удалось сохранить выбор. Проверьте интернет или настройки Supabase.",hide:"Скрыть",manage:"Персонажи",back:"← К помощи",voicePlaceholder:"Напишите сообщение или скажите «Эй, SEVI»…",volume:"Громкость",speed:"Скорость",micDenied:"Доступ к микрофону запрещён. Проверьте настройки браузера.",stopped:"Озвучивание остановлено.",handsfreeStart:"Включить вызов SEVI",handsfreeStop:"Выключить SEVI",handsfreeListening:"SEVI активирован. Скажите «Эй, SEVI» или «SEVI», пока страница открыта.",handsfreeOff:"Вызов SEVI выключен.",wakeWaiting:"Скажите «Эй, SEVI», чтобы позвать меня.",wakeAcknowledged:"Я слушаю. Чем могу помочь?",wakeUnsupported:"Этот браузер не поддерживает вызов SEVI. Можно написать текстом.",send:"Отправить",speak:"🔊 Слушать",voiceOn:"Голосовые ответы",voiceNote:"Один раз включите SEVI, затем скажите «Эй, SEVI» или «SEVI». Браузер показывает индикатор использования микрофона; некоторые браузеры распознают речь через внешний сервис.",micUnsupported:"Этот браузер не поддерживает распознавание речи. Введите текст вручную.",listening:"Слушаю… говорите.",heard:"Речь преобразована в текст. Нажмите «Выполнить».",emptyVoice:"Сначала произнесите команду или введите текст.",unknownVoice:"Я не понял запрос. Попробуйте сформулировать его иначе.",openedTasks:"Открываю задания.",openedGuides:"Открываю материалы.",openedResults:"Открываю результаты.",openedHelp:"Открываю помощь.",openedDashboard:"Открываю главную страницу.",openedCalendar:"Открываю календарь.",openedNews:"Открываю новости.",openedStore:"Открываю магазин.",openedPurchases:"Открываю покупки.",openedSettings:"Открываю настройки.",speechUnsupported:"На этом устройстве нет функции озвучивания текста."},
  tr: {chooseTitle:"Kişisel yardımcınızı seçin",chooseText:"İlk seçiminiz ücretsizdir. Daha sonra başka bir karaktere geçmek için onu ayrıca açabilirsiniz.",chooseFoot:"Seçiminiz hesabınıza kaydedilir ve tekrar sorulmaz.",freeFirst:"İLK SEÇİM — ÜCRETSİZ",selected:"Seçildi",owned:"Sizde var",locked:"Kilitli",choose:"Seç",buy:"Satın al",manageIntro:"Yardımcınızı seçin. Kilitli karakterleri belirtilen fiyattan açabilirsiniz.",saved:"Yardımcınız profilinize kaydedildi.",already:"İlk seçiminiz tamamlandı. Diğer karakterleri ayrıca açabilirsiniz.",chooseError:"Seçim kaydedilemedi. İnternet veya Supabase ayarlarınızı kontrol edin.",hide:"Gizle",manage:"Karakterler",back:"← Yardıma dön",voicePlaceholder:"Mesaj yazın veya “Hey SEVI” deyin…",volume:"Ses",speed:"Hız",micDenied:"Mikrofon izni verilmedi. Tarayıcı ayarlarını kontrol edin.",stopped:"Ses durduruldu.",handsfreeStart:"SEVI çağrısını aç",handsfreeStop:"SEVI'yi kapat",handsfreeListening:"SEVI etkin. Sayfa açıkken “Hey SEVI” veya “SEVI” deyin.",handsfreeOff:"SEVI çağrısı kapalı.",wakeWaiting:"Beni uyandırmak için “Hey SEVI” deyin.",wakeAcknowledged:"Dinliyorum. Nasıl yardımcı olabilirim?",wakeUnsupported:"Bu tarayıcı SEVI çağrısını desteklemiyor. Metin yazabilirsiniz.",send:"Gönder",speak:"🔊 Dinle",voiceOn:"Sesli yanıtlar",voiceNote:"SEVI'yi bir kez açın, sonra “Hey SEVI” veya “SEVI” deyin. Tarayıcı mikrofon kullanım göstergesini gösterir; bazı tarayıcılar konuşmayı harici bir hizmette işler.",micUnsupported:"Bu tarayıcı konuşma tanımayı desteklemiyor. Metni elle yazabilirsiniz.",listening:"Dinliyorum… konuşun.",heard:"Konuşma metne çevrildi. Çalıştır'a basın.",emptyVoice:"Önce bir komut söyleyin veya metin girin.",unknownVoice:"İsteğinizi anlayamadım. Lütfen başka şekilde ifade edin.",openedTasks:"Görevler açılıyor.",openedGuides:"Rehberler açılıyor.",openedResults:"Sonuçlar açılıyor.",openedHelp:"Yardım açılıyor.",openedDashboard:"Ana sayfa açılıyor.",openedCalendar:"Takvim açılıyor.",openedNews:"Haberler açılıyor.",openedStore:"Mağaza açılıyor.",openedPurchases:"Satın almalar açılıyor.",openedSettings:"Ayarlar açılıyor.",speechUnsupported:"Bu cihazda metin seslendirme bulunmuyor."}
};
function assistantUiText(key) { return assistantUiStrings[activeLanguage]?.[key] || assistantUiStrings.uz[key] || key; }
let assistantFirstChoiceCompleted = false;
let assistantHidden = false;
let assistantVoiceRecognition = null;
let assistantHandsFreeRecognition = null;
let assistantHandsFreeEnabled = false;
let assistantHandsFreeRestartTimer = null;
let assistantWakeConversationUntil = 0;
let assistantVoiceRepliesEnabled = false;
let assistantLastSpokenText = "";
let assistantChatHistory = [];
let assistantChatSending = false;

const assistantAnimalCatalog = [
  { id: "penguin", image: "assets/animals/penguin-assistant.png", price: 0 },
  { id: "panda", image: "assets/animals/panda.png", price: 1000 },
  { id: "eagle", image: "assets/animals/eagle.png", price: 1000 },
  { id: "cat", image: "assets/animals/cat.png", price: 1000 },
  { id: "human", image: "assets/animals/human-avatar.png", price: 5000 }
];
let assistantOwnedAnimals = new Set(["penguin"]);
let activeAssistantAnimal = "penguin";
let assistantSchemaReady = false;
let assistantStatusKind = "";

// Admin status is read only from Supabase app_metadata (server-controlled JWT claim).
// Never use user_metadata or a browser-editable email flag for privileged access.
function isCurrentUserAdmin() {
  return currentUserIsAdmin;
}
async function loadCurrentUserAccess(user = currentUser) {
  currentUserIsAdmin = false;
  currentUserIsVip = false;

  if (!user?.id) return;

  const [adminResult, vipResult] = await Promise.all([
    supabaseClient
      .from("sevened_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle(),

    supabaseClient
      .from("sevened_vip_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle()
  ]);

  if (!currentUser || currentUser.id !== user.id) return;

  if (adminResult.error) console.error(adminResult.error);
  if (vipResult.error) console.error(vipResult.error);

  currentUserIsAdmin = !adminResult.error && Boolean(adminResult.data);
  currentUserIsVip = !vipResult.error && Boolean(vipResult.data);

  updateProfileModalContent();
}

function assistantText(key) {
  return translations[activeLanguage]?.[key] || translations.uz[key] || "";
}

function setAssistantStatus(kind = "") {
  assistantStatusKind = kind;
  const message = kind ? assistantText(kind) : "";
  const status = document.getElementById("assistantStatus");
  if (status) {
    status.textContent = message;
    status.dataset.state = ["saveAnimalError", "paymentError", "paymentSetup", "paymentFailed", "schemaMissing"].includes(kind) ? "error" : "info";
  }
  const inventoryStatus = document.getElementById("inventoryCharacterStatus");
  if (inventoryStatus) {
    inventoryStatus.textContent = message;
    inventoryStatus.dataset.state = ["saveAnimalError", "paymentError", "paymentSetup", "paymentFailed", "schemaMissing"].includes(kind) ? "error" : "info";
  }
}

function renderAnimalStore() {
  // The companion is managed from the helper chat; the launcher reflects the active choice.
  const t = translations[activeLanguage] || translations.uz;
  const active = assistantAnimalCatalog.find(item => item.id === activeAssistantAnimal) || assistantAnimalCatalog[0];
  const launcherImage = document.getElementById("assistantAvatarImage");
  if (launcherImage) {
    launcherImage.src = active.image;
    launcherImage.alt = `${t.animalNames[active.id] || active.id} SEVENED yordamchisi`;
  }
  if (assistantStatusKind) setAssistantStatus(assistantStatusKind);
}
async function loadAssistantState() {
  if (!currentUser) {
    assistantOwnedAnimals = new Set(["penguin"]);
    activeAssistantAnimal = "penguin";
    assistantSchemaReady = false;
    assistantFirstChoiceCompleted = true;
    assistantHidden = false;
    closeAssistantOnboarding();
    renderAnimalStore();
    applyAssistantHiddenState();
    return;
  }

  const userId = currentUser.id;
  const [unlocksResult, settingsResult] = await Promise.all([
    supabaseClient.from("user_animal_unlocks").select("animal_id").eq("user_id", userId),
    supabaseClient.from("user_assistant_settings").select("active_animal,first_choice_completed,assistant_hidden").eq("user_id", userId).maybeSingle()
  ]);

  if (!currentUser || currentUser.id !== userId) return;

  if (unlocksResult.error || settingsResult.error) {
    assistantSchemaReady = false;
    assistantOwnedAnimals = new Set(["penguin"]);
    activeAssistantAnimal = "penguin";
    assistantFirstChoiceCompleted = true;
    assistantHidden = false;
    closeAssistantOnboarding();
    console.warn("SEVENED assistant tables are not ready:", unlocksResult.error || settingsResult.error);
    renderAnimalStore();
    applyAssistantHiddenState();
    setAssistantStatus("schemaMissing");
    return;
  }

  assistantSchemaReady = true;
  assistantOwnedAnimals = new Set(["penguin", ...(unlocksResult.data || []).map(row => row.animal_id)]);
  if (isCurrentUserAdmin()) {
    assistantAnimalCatalog.forEach(animal => assistantOwnedAnimals.add(animal.id));
  }
  const savedAnimal = settingsResult.data?.active_animal || "penguin";
  activeAssistantAnimal = assistantOwnedAnimals.has(savedAnimal) ? savedAnimal : "penguin";
  assistantFirstChoiceCompleted = Boolean(settingsResult.data?.first_choice_completed);
  assistantHidden = Boolean(settingsResult.data?.assistant_hidden) || localStorage.getItem(`sevened-assistant-hidden-${userId}`) === "true";
  renderAnimalStore();
  applyAssistantHiddenState();
  if (assistantFirstChoiceCompleted) closeAssistantOnboarding();
  else openAssistantOnboarding();
  renderAssistantCharacterManager();
  setAssistantStatus(assistantStatusKind === "schemaMissing" ? "" : assistantStatusKind);
}

function renderAssistantOnboarding() {
  const modal = document.getElementById("assistantOnboarding");
  const grid = document.getElementById("assistantOnboardingGrid");
  if (!modal || !grid) return;
  const title = document.getElementById("assistantOnboardingTitle");
  const copy = document.getElementById("assistantOnboardingText");
  const foot = document.getElementById("assistantOnboardingFoot");
  if (title) title.textContent = assistantUiText("chooseTitle");
  if (copy) copy.textContent = assistantUiText("chooseText");
  if (foot) foot.textContent = assistantUiText("chooseFoot");
  const t = translations[activeLanguage] || translations.uz;
  grid.innerHTML = assistantAnimalCatalog.map(animal => `
    <button type="button" class="assistant-onboarding-card" data-first-assistant-choice="${animal.id}">
      <img src="${animal.image}" alt="" draggable="false" loading="eager"/>
      <strong>${escapeHTML(t.animalNames[animal.id] || animal.id)}</strong>
      <small>${escapeHTML(assistantUiText("freeFirst"))}</small>
    </button>`).join("");
  grid.querySelectorAll("[data-first-assistant-choice]").forEach(button => {
    button.addEventListener("click", () => completeAssistantFirstChoice(button.dataset.firstAssistantChoice, button));
  });
}
function openAssistantOnboarding() {
  if (!currentUser || assistantFirstChoiceCompleted) return;
  const modal = document.getElementById("assistantOnboarding");
  if (!modal) return;
  renderAssistantOnboarding();
  modal.hidden = false;
  document.body.classList.add("assistant-onboarding-open");
}
function closeAssistantOnboarding() {
  const modal = document.getElementById("assistantOnboarding");
  if (modal) modal.hidden = true;
  document.body.classList.remove("assistant-onboarding-open");
}
async function completeAssistantFirstChoice(animalId, button) {
  if (!currentUser || !assistantSchemaReady || assistantFirstChoiceCompleted) return;
  if (!assistantAnimalCatalog.some(animal => animal.id === animalId)) return;
  const status = document.getElementById("assistantOnboardingStatus");
  const grid = document.getElementById("assistantOnboardingGrid");
  grid?.querySelectorAll("button").forEach(item => item.disabled = true);
  if (button) button.classList.add("is-selecting");
  try {
    const { data, error } = await supabaseClient.rpc("complete_assistant_first_choice", { p_animal_id: animalId });
    if (error || data !== true) throw error || new Error("First choice was not saved.");
    assistantFirstChoiceCompleted = true;
    if (animalId !== "penguin") assistantOwnedAnimals.add(animalId);
    activeAssistantAnimal = animalId;
    assistantHidden = false;
    closeAssistantOnboarding();
    renderAnimalStore();
    applyAssistantHiddenState();
    renderAssistantCharacterManager();
    setAssistantStatus("");
    if (typeof loadInventoryState === "function") await loadInventoryState();
  } catch (error) {
    console.error("SEVENED first assistant choice:", error);
    if (status) status.textContent = assistantUiText("chooseError");
    grid?.querySelectorAll("button").forEach(item => item.disabled = false);
  }
}
function renderAssistantCharacterManager() {
  const grid = document.getElementById("assistantCharactersGrid");
  const intro = document.getElementById("assistantCharactersIntro");
  if (!grid) return;
  if (intro) intro.textContent = assistantUiText("manageIntro");
  const t = translations[activeLanguage] || translations.uz;
  grid.innerHTML = assistantAnimalCatalog.map(animal => {
    const active = animal.id === activeAssistantAnimal;
    const owned = assistantOwnedAnimals.has(animal.id) || isCurrentUserAdmin();
    const price = Number(animal.price || 0);
    const status = active ? assistantUiText("selected") : owned ? assistantUiText("owned") : `${price.toLocaleString("uz-UZ")} so‘m`;
    return `<button type="button" class="assistant-character-card ${active ? "is-active" : ""} ${owned ? "" : "is-locked"}" data-assistant-character="${animal.id}" data-owned="${owned ? "true" : "false"}">
      <img src="${animal.image}" alt="" loading="lazy" draggable="false"/><strong>${escapeHTML(t.animalNames[animal.id] || animal.id)}</strong><small>${escapeHTML(status)}</small>
    </button>`;
  }).join("");
}

async function setActiveAssistantAnimal(animalId) {
  if (!currentUser) {
    setAssistantStatus("signInRequired");
    return;
  }
  if (!assistantSchemaReady) {
    setAssistantStatus("schemaMissing");
    return;
  }
  if (!assistantOwnedAnimals.has(animalId)) return;
  if (activeAssistantAnimal === animalId) return;

  const previous = activeAssistantAnimal;
  activeAssistantAnimal = animalId;
  renderAnimalStore();
  const { error } = await supabaseClient
    .from("user_assistant_settings")
    .update({ active_animal: animalId, updated_at: new Date().toISOString() })
    .eq("user_id", currentUser.id);

  if (error) {
    activeAssistantAnimal = previous;
    renderAnimalStore();
    setAssistantStatus("saveAnimalError");
    console.error("Could not save active assistant animal:", error);
    return;
  }
  setAssistantStatus("");
  if (typeof loadInventoryState === "function") await loadInventoryState();
}

async function beginAnimalPurchase(animalId) {
  if (!currentUser) {
    setAssistantStatus("signInRequired");
    return;
  }
  if (!assistantSchemaReady) {
    setAssistantStatus("schemaMissing");
    return;
  }
  if (assistantOwnedAnimals.has(animalId) || animalId === "penguin") return;

  const button = document.querySelector(`[data-animal-action="purchase"][data-animal-id="${animalId}"]`);
  if (button) { button.disabled = true; button.textContent = "..."; }
  try {
    const { data, error } = await supabaseClient.functions.invoke("create-animal-checkout", {
      body: { animal_id: animalId }
    });
    if (error) throw error;
    const checkoutUrl = data?.checkout_url;
    if (!checkoutUrl) {
      const message = data?.message || assistantText("paymentSetup");
      setAssistantStatus("paymentSetup");
      if (data?.message) console.info("Animal checkout not available:", message);
      return;
    }
    const parsedUrl = new URL(checkoutUrl);
    if (parsedUrl.protocol !== "https:" || !(parsedUrl.hostname === "payme.uz" || parsedUrl.hostname.endsWith(".payme.uz"))) {
      throw new Error("Payment checkout URL is not an approved Payme address.");
    }
    window.location.assign(parsedUrl.href);
  } catch (error) {
    console.error("Animal purchase checkout:", error);
    setAssistantStatus("paymentSetup");
  } finally {
    if (button && document.contains(button)) {
      button.disabled = false;
      renderAnimalStore();
    }
  }
}




// ======================================================
// SEVENED STORE — products, Payme checkout and purchases
// ======================================================
let storeProducts = [];
let myStoreOrders = [];

const storeCopy = {
  uz: {
    heroTitle:"Bilimingizga sarmoya kiriting",heroText:"Kerakli materialni tanlang, xavfsiz to‘lov qiling va xaridingizni profilingizda saqlang.",security:"Xavfsiz xarid",adminDescription:"Yangi raqamli mahsulot qo‘shing. Fayl maxfiy saqlanadi va faqat to‘lovdan keyin yuklab olinadi.",productTitle:"Mahsulot nomi",categoryLabel:"Kategoriya",priceLabel:"Narxi (so‘m)",descriptionLabel:"Qisqacha tavsif",fileLabelAdmin:"Raqamli fayl (PDF, DOCX, PPTX, XLSX yoki ZIP; 40 MB gacha)",purchaseTitle:"Mening xaridlarim",purchaseSubtitle:"To‘lov tasdiqlangan mahsulotlar, buyurtmalar va yuklab olishlar.",summaryTotal:"Jami xaridlar",summaryPaid:"To‘lov tasdiqlangan",summaryPending:"Kutilayotgan buyurtmalar",goStore:"Do‘konga o‘tish →",
    title:"Do‘kon", subtitle:"O‘quv qo‘llanmalar, PDF materiallar va raqamli mahsulotlar.",
    empty:"Hozircha do‘konda mahsulot yo‘q. Administrator yangi mahsulot joylagach, shu yerda ko‘rinadi.",
    loadError:"Mahsulotlarni yuklab bo‘lmadi: ", signedOut:"Mahsulotlarni ko‘rish uchun tizimga kiring.",
    buy:"Sotib olish", resume:"To‘lovni davom ettirish", owned:"Xarid qilingan", inactive:"Nofaol", price:"Narx", admin:"Do‘kon boshqaruvi",
    add:"Mahsulotni joylash", adding:"Joylanmoqda…", added:"Mahsulot do‘konga qo‘shildi.",
    required:"Mahsulot nomi, narxi va faylni to‘ldiring.", fileType:"PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX yoki ZIP faylini tanlang.",
    fileSize:"Fayl 40 MB dan katta bo‘lmasligi kerak.", adminOnly:"Mahsulot joylash faqat administrator uchun.",
    uploadError:"Fayl yuklanmadi: ", saveError:"Mahsulot saqlanmadi: ", checkout:"Payme oynasi ochilmoqda…",
    paymentNotReady:"Payme hali sozlanmagan. Merchant ma’lumotlari qo‘shilmaguncha to‘lov va mahsulot ochilmaydi.",
    signIn:"Xarid qilish uchun tizimga kiring.", checkoutError:"To‘lovni boshlashda xatolik: ",
    alreadyOwned:"Bu mahsulot sizda avvaldan xarid qilingan.", ordersLoadError:"Xaridlarni yuklab bo‘lmadi: ",
    noOrders:"Hozircha xaridlar yo‘q. Do‘kondan biror material tanlang.",
    pending:"To‘lov kutilmoqda", paid:"To‘lov tasdiqlandi", failed:"To‘lov amalga oshmadi",
    download:"Yuklab olish", downloading:"Yuklab olish havolasi tayyorlanmoqda…", downloadError:"Faylni olishda xatolik: ",
    orderCount:"Jami xaridlar", paidCount:"To‘lov tasdiqlangan", pendingCount:"Kutilayotgan buyurtmalar",
    productNotFound:"Mahsulot topilmadi yoki sotuvdan olingan.", search:"Mahsulot qidirish…",
    allCategories:"Barcha kategoriyalar", guide:"Qo‘llanma", course:"Kurs materiali", template:"Shablon", other:"Boshqa",
    inactiveAction:"Sotuvdan olish", activate:"Sotuvga chiqarish", statusChanged:"Mahsulot holati yangilandi.",
    hide:"Yashirish", fileLabel:"Raqamli fayl", description:"Tavsif"
  },
  en: {
    heroTitle:"Invest in your learning",heroText:"Choose a resource, pay securely and keep your purchase in your account.",security:"Secure checkout",adminDescription:"Add a digital product. Files stay private and become downloadable only after payment.",productTitle:"Product name",categoryLabel:"Category",priceLabel:"Price (UZS)",descriptionLabel:"Short description",fileLabelAdmin:"Digital file (PDF, DOCX, PPTX, XLSX or ZIP; up to 40 MB)",purchaseTitle:"My purchases",purchaseSubtitle:"Paid products, orders and downloads.",summaryTotal:"Total purchases",summaryPaid:"Payment confirmed",summaryPending:"Pending orders",goStore:"Go to Store →",
    title:"Store", subtitle:"Study guides, PDF resources and digital products.",
    empty:"No products yet. Items added by the administrator will appear here.",
    loadError:"Could not load products: ", signedOut:"Sign in to browse products.",
    buy:"Buy now", resume:"Continue payment", owned:"Purchased", inactive:"Inactive", price:"Price", admin:"Store management",
    add:"Publish product", adding:"Publishing…", added:"Product added to the store.",
    required:"Enter a product name, price and file.", fileType:"Choose a PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX or ZIP file.",
    fileSize:"File must be 40 MB or smaller.", adminOnly:"Only an administrator can publish products.",
    uploadError:"File upload failed: ", saveError:"Product could not be saved: ", checkout:"Opening Payme…",
    paymentNotReady:"Payme is not configured. Payment and delivery remain unavailable until merchant credentials are set.",
    signIn:"Sign in to purchase.", checkoutError:"Could not start checkout: ",
    alreadyOwned:"You have already purchased this product.", ordersLoadError:"Could not load purchases: ",
    noOrders:"No purchases yet. Choose a resource from the Store.",
    pending:"Payment pending", paid:"Payment confirmed", failed:"Payment failed",
    download:"Download", downloading:"Preparing download link…", downloadError:"Could not get the file: ",
    orderCount:"Total orders", paidCount:"Paid orders", pendingCount:"Pending orders",
    productNotFound:"Product not found or no longer available.", search:"Search products…",
    allCategories:"All categories", guide:"Study guide", course:"Course material", template:"Template", other:"Other",
    inactiveAction:"Unpublish", activate:"Publish", statusChanged:"Product status updated.",
    hide:"Hide", fileLabel:"Digital file", description:"Description"
  },
  ru: {
    heroTitle:"Инвестируйте в свои знания",heroText:"Выберите материал, оплатите безопасно и сохраните покупку в аккаунте.",security:"Безопасная оплата",adminDescription:"Добавьте цифровой продукт. Файлы хранятся закрыто и доступны для скачивания только после оплаты.",productTitle:"Название товара",categoryLabel:"Категория",priceLabel:"Цена (UZS)",descriptionLabel:"Краткое описание",fileLabelAdmin:"Цифровой файл (PDF, DOCX, PPTX, XLSX или ZIP; до 40 МБ)",purchaseTitle:"Мои покупки",purchaseSubtitle:"Оплаченные товары, заказы и загрузки.",summaryTotal:"Всего покупок",summaryPaid:"Оплата подтверждена",summaryPending:"Ожидают оплаты",goStore:"Перейти в магазин →",
    title:"Магазин", subtitle:"Учебные пособия, PDF-материалы и цифровые продукты.",
    empty:"Пока товаров нет. Здесь появятся материалы, добавленные администратором.",
    loadError:"Не удалось загрузить товары: ", signedOut:"Войдите, чтобы просматривать товары.",
    buy:"Купить", resume:"Продолжить оплату", owned:"Куплено", inactive:"Неактивен", price:"Цена", admin:"Управление магазином",
    add:"Опубликовать товар", adding:"Публикация…", added:"Товар добавлен в магазин.",
    required:"Укажите название, цену и файл.", fileType:"Выберите PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX или ZIP.",
    fileSize:"Размер файла не должен превышать 40 МБ.", adminOnly:"Публиковать товары может только администратор.",
    uploadError:"Ошибка загрузки файла: ", saveError:"Не удалось сохранить товар: ", checkout:"Открываем Payme…",
    paymentNotReady:"Payme не настроен. Оплата и выдача товара недоступны до настройки данных продавца.",
    signIn:"Войдите, чтобы совершить покупку.", checkoutError:"Не удалось начать оплату: ",
    alreadyOwned:"Вы уже приобрели этот товар.", ordersLoadError:"Не удалось загрузить покупки: ",
    noOrders:"Покупок пока нет. Выберите материал в магазине.",
    pending:"Ожидается оплата", paid:"Оплата подтверждена", failed:"Оплата не прошла",
    download:"Скачать", downloading:"Готовим ссылку для скачивания…", downloadError:"Не удалось получить файл: ",
    orderCount:"Всего заказов", paidCount:"Оплачено", pendingCount:"Ожидают оплаты",
    productNotFound:"Товар не найден или больше не продаётся.", search:"Поиск товаров…",
    allCategories:"Все категории", guide:"Пособие", course:"Материалы курса", template:"Шаблон", other:"Другое",
    inactiveAction:"Снять с продажи", activate:"Опубликовать", statusChanged:"Статус товара обновлён.",
    hide:"Скрыть", fileLabel:"Цифровой файл", description:"Описание"
  },
  tr: {
    heroTitle:"Öğreniminize yatırım yapın",heroText:"Bir kaynak seçin, güvenli ödeme yapın ve satın alımınızı hesabınızda saklayın.",security:"Güvenli ödeme",adminDescription:"Dijital ürün ekleyin. Dosyalar gizli tutulur ve yalnızca ödeme onaylandıktan sonra indirilebilir.",productTitle:"Ürün adı",categoryLabel:"Kategori",priceLabel:"Fiyat (UZS)",descriptionLabel:"Kısa açıklama",fileLabelAdmin:"Dijital dosya (PDF, DOCX, PPTX, XLSX veya ZIP; en fazla 40 MB)",purchaseTitle:"Satın aldıklarım",purchaseSubtitle:"Ödenen ürünler, siparişler ve indirmeler.",summaryTotal:"Toplam satın alım",summaryPaid:"Ödeme onaylandı",summaryPending:"Bekleyen siparişler",goStore:"Mağazaya git →",
    title:"Mağaza", subtitle:"Ders kılavuzları, PDF kaynakları ve dijital ürünler.",
    empty:"Henüz ürün yok. Yönetici tarafından eklenen ürünler burada görünecek.",
    loadError:"Ürünler yüklenemedi: ", signedOut:"Ürünleri görmek için giriş yapın.",
    buy:"Satın al", resume:"Ödemeye devam et", owned:"Satın alındı", inactive:"Etkin değil", price:"Fiyat", admin:"Mağaza yönetimi",
    add:"Ürünü yayınla", adding:"Yayınlanıyor…", added:"Ürün mağazaya eklendi.",
    required:"Ürün adı, fiyat ve dosya girin.", fileType:"PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX veya ZIP seçin.",
    fileSize:"Dosya 40 MB veya daha küçük olmalıdır.", adminOnly:"Ürünleri yalnızca yönetici yayınlayabilir.",
    uploadError:"Dosya yüklenemedi: ", saveError:"Ürün kaydedilemedi: ", checkout:"Payme açılıyor…",
    paymentNotReady:"Payme yapılandırılmadı. Satıcı bilgileri ayarlanana kadar ödeme ve teslimat kullanılamaz.",
    signIn:"Satın almak için giriş yapın.", checkoutError:"Ödeme başlatılamadı: ",
    alreadyOwned:"Bu ürünü zaten satın aldınız.", ordersLoadError:"Satın alımlar yüklenemedi: ",
    noOrders:"Henüz satın alma yok. Mağazadan bir kaynak seçin.",
    pending:"Ödeme bekleniyor", paid:"Ödeme onaylandı", failed:"Ödeme başarısız",
    download:"İndir", downloading:"İndirme bağlantısı hazırlanıyor…", downloadError:"Dosya alınamadı: ",
    orderCount:"Toplam sipariş", paidCount:"Ödenen", pendingCount:"Bekleyen",
    productNotFound:"Ürün bulunamadı veya satışta değil.", search:"Ürün ara…",
    allCategories:"Tüm kategoriler", guide:"Ders kılavuzu", course:"Kurs materyali", template:"Şablon", other:"Diğer",
    inactiveAction:"Yayından kaldır", activate:"Yayınla", statusChanged:"Ürün durumu güncellendi.",
    hide:"Gizle", fileLabel:"Dijital dosya", description:"Açıklama"
  }
};

function storeText(key) {
  return (storeCopy[activeLanguage] || storeCopy.uz)[key] || storeCopy.uz[key] || key;
}

function applyStoreLanguage() {
  const title = $("#store h2");
  if (title) title.innerHTML = `<img class="section-title-3d-icon" src="assets/icons3d/cart.png" alt="" aria-hidden="true"/> ${storeText("title")}`;
  const subtitle = $("#store .section-heading .muted");
  if (subtitle) subtitle.textContent = storeText("subtitle");
  const textIds = {
    storeHeroTitle:"heroTitle", storeHeroText:"heroText", storeSecurityText:"security",
    storeAdminDescription:"adminDescription", storeProductTitleLabel:"productTitle",
    storeProductCategoryLabel:"categoryLabel", storeProductPriceLabel:"priceLabel",
    storeProductDescriptionLabel:"descriptionLabel", storeProductFileLabel:"fileLabelAdmin",
    purchaseTitle:"purchaseTitle", purchaseSubtitle:"purchaseSubtitle",
    purchaseSummaryTotal:"summaryTotal", purchaseSummaryPaid:"summaryPaid",
    purchaseSummaryPending:"summaryPending", purchaseGoStore:"goStore"
  };
  Object.entries(textIds).forEach(([id,key]) => { const el=$("#"+id); if(el) el.textContent=storeText(key); });
  const adminTitle=$("#storeAdminTitle"); if(adminTitle) adminTitle.textContent=`♛ ${storeText("admin")}`;
  const adminAdd=$("#storeProductSubmit"); if(adminAdd) adminAdd.textContent=`+ ${storeText("add")}`;
  const search = $("#storeSearch");
  if (search) search.placeholder = storeText("search");
  const category = $("#storeCategoryFilter");
  if (category && category.options.length >= 5) {
    category.options[0].text = storeText("allCategories");
    category.options[1].text = storeText("guide");
    category.options[2].text = storeText("course");
    category.options[3].text = storeText("template");
    category.options[4].text = storeText("other");
  }
  renderStoreProducts();
  renderMyStoreOrders();
}

function storeFormatPrice(value) {
  return `${Number(value || 0).toLocaleString(({uz:"uz-UZ",en:"en-GB",ru:"ru-RU",tr:"tr-TR"})[activeLanguage] || "uz-UZ")} so‘m`;
}

function storeProductCategory(category) {
  return storeText(category === "guide" ? "guide" : category === "course" ? "course" : category === "template" ? "template" : "other");
}

async function loadStoreProducts() {
  const grid = $("#storeProductsGrid");
  if (!grid) return;
  const admin = isCurrentUserAdmin();
  $("#storeAdminPanel")?.classList.toggle("hidden", !admin);
  let query = supabaseClient.from("store_products").select("id,title,description,category,price_uzs,file_name,is_active,created_at");
  if (!admin) query = query.eq("is_active", true);
  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) {
    console.warn("Store products unavailable:", error);
    grid.innerHTML = `<div class="panel store-empty">${escapeHTML(storeText("loadError") + error.message)}</div>`;
    return;
  }
  storeProducts = data || [];
  renderStoreProducts();
}

function renderStoreProducts() {
  const grid = $("#storeProductsGrid");
  if (!grid) return;
  const search = ($("#storeSearch")?.value || "").trim().toLocaleLowerCase();
  const category = $("#storeCategoryFilter")?.value || "all";
  const products = storeProducts.filter(product =>
    (product.is_active || isCurrentUserAdmin()) &&
    (category === "all" || product.category === category) &&
    (!search || `${product.title} ${product.description || ""}`.toLocaleLowerCase().includes(search))
  );
  const empty = $("#storeEmptyState");
  if (empty) empty.classList.toggle("hidden", products.length > 0);
  if (!products.length) {
    grid.innerHTML = "";
    return;
  }
  grid.innerHTML = products.map(product => {
    const owned = myStoreOrders.some(order => order.product_id === product.id && order.status === "paid");
    const admin = isCurrentUserAdmin();
    const symbol = product.category === "course" ? "▣" : product.category === "template" ? "▤" : "▧";
    return `<article class="panel store-product-card ${product.is_active ? "" : "is-inactive"}">
      <div class="store-product-art"><span class="store-product-symbol">${symbol}</span><span class="store-product-category">${escapeHTML(storeProductCategory(product.category))}</span></div>
      <div class="store-product-copy"><h3>${escapeHTML(product.title)}</h3><p>${escapeHTML(product.description || "")}</p></div>
      <div class="store-product-bottom">
        <strong>${storeFormatPrice(product.price_uzs)}</strong>
        ${admin
          ? `<button type="button" class="secondary-button store-admin-toggle" data-store-toggle="${product.id}" data-active="${product.is_active}">${product.is_active ? storeText("inactiveAction") : storeText("activate")}</button>`
          : owned
            ? `<span class="store-owned-label">✓ ${storeText("owned")}</span>`
            : `<button type="button" class="primary-button store-buy-button" data-store-buy="${product.id}">${storeText("buy")}</button>`}
      </div>
    </article>`;
  }).join("");
}

async function createStoreProduct(event) {
  event.preventDefault();
  const status = $("#storeAdminStatus");
  const button = $("#storeProductSubmit");
  const setStatus = (message, isError=false) => {
    if (status) {
      status.textContent = message;
      status.classList.toggle("is-error", isError);
      status.classList.toggle("is-success", !isError && Boolean(message));
    }
  };
  if (!currentUser || !isCurrentUserAdmin()) { setStatus(storeText("adminOnly"), true); return; }

  const title = $("#storeProductTitle")?.value.trim() || "";
  const description = $("#storeProductDescription")?.value.trim() || "";
  const category = $("#storeProductCategory")?.value || "guide";
  const price = Number($("#storeProductPrice")?.value);
  const file = $("#storeProductFile")?.files?.[0];
  const allowedTypes = new Set([
    "application/pdf", "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/zip", "application/x-zip-compressed"
  ]);
  const ext = (file?.name.split(".").pop() || "").toLowerCase();
  if (!title || !Number.isInteger(price) || price < 1000 || price > 20000000 || !file) { setStatus(storeText("required"), true); return; }
  if (!["pdf","doc","docx","ppt","pptx","xls","xlsx","zip"].includes(ext) || (file.type && !allowedTypes.has(file.type))) {
    setStatus(storeText("fileType"), true); return;
  }
  if (file.size > 40 * 1024 * 1024) { setStatus(storeText("fileSize"), true); return; }

  if (button) { button.disabled = true; button.textContent = storeText("adding"); }
  try {
    const productId = crypto.randomUUID();
    const safeName = safeFileName(file.name);
    const filePath = `${currentUser.id}/${productId}/${safeName}`;
    const { error: uploadError } = await supabaseClient.storage.from("store-files").upload(filePath, file, {
      upsert: false, contentType: file.type || "application/octet-stream", cacheControl: "3600"
    });
    if (uploadError) throw new Error(storeText("uploadError") + uploadError.message);

    const { error: insertError } = await supabaseClient.from("store_products").insert({
      id: productId, title, description, category, price_uzs: price,
      file_path: filePath, file_name: file.name, is_active: true, created_by: currentUser.id
    });
    if (insertError) {
      await supabaseClient.storage.from("store-files").remove([filePath]);
      throw new Error(storeText("saveError") + insertError.message);
    }
    $("#storeProductForm")?.reset();
    setStatus(storeText("added"));
    await loadStoreProducts();
  } catch (error) {
    console.error("Store product publish failed:", error);
    setStatus(error.message || String(error), true);
  } finally {
    if (button) { button.disabled = false; button.textContent = storeText("add"); }
  }
}

async function beginStorePurchase(productId, button) {
  if (!currentUser) { showMessage(storeText("signIn")); return; }
  if (button) { button.disabled = true; button.textContent = storeText("checkout"); }
  try {
    const { data, error } = await supabaseClient.functions.invoke("create-store-checkout", {
      body: { product_id: productId }
    });
    if (error) {
      let detail = error.message || storeText("checkoutError");
      try {
        const response = error.context;
        if (response && typeof response.json === "function") {
          const payload = await response.json();
          detail = payload.message || payload.error || detail;
        }
      } catch { /* retain the SDK's message */ }
      throw new Error(detail);
    }
    const checkoutUrl = data?.checkout_url;
    if (!checkoutUrl) throw new Error(storeText("paymentNotReady"));
    const url = new URL(checkoutUrl);
    if (url.protocol !== "https:" || !["checkout.paycom.uz", "test.paycom.uz"].includes(url.hostname)) {
      throw new Error("Payme checkout URL is not trusted.");
    }
    window.location.assign(url.href);
  } catch (error) {
    console.error("Store checkout failed:", error);
    showMessage((error.message || storeText("checkoutError")) + (error.message?.includes("PAYMENT_NOT_CONFIGURED") ? `\n${storeText("paymentNotReady")}` : ""));
    if (button) { button.disabled = false; button.textContent = storeText("buy"); }
  }
}

async function toggleStoreProduct(productId, nextActive) {
  if (!currentUser || !isCurrentUserAdmin()) return;
  const { error } = await supabaseClient.from("store_products").update({ is_active: nextActive }).eq("id", productId);
  if (error) { showMessage(storeText("saveError") + error.message); return; }
  await loadStoreProducts();
}

async function loadMyStoreOrders() {
  const grid = $("#purchaseHistoryGrid");
  if (!grid) return;
  if (!currentUser) {
    myStoreOrders = [];
    renderMyStoreOrders();
    return;
  }
  const { data, error } = await supabaseClient
    .from("store_purchase_orders")
    .select("id,product_id,product_title,amount_uzs,status,created_at,paid_at")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });
  if (error) {
    console.warn("Purchase history unavailable:", error);
    grid.innerHTML = `<div class="panel purchase-empty">${escapeHTML(storeText("ordersLoadError") + error.message)}</div>`;
    return;
  }
  myStoreOrders = data || [];
  renderMyStoreOrders();
  renderStoreProducts();
}

function renderMyStoreOrders() {
  const grid = $("#purchaseHistoryGrid");
  if (!grid) return;
  const total = myStoreOrders.length;
  const paidOrders = myStoreOrders.filter(order => order.status === "paid");
  const paid = paidOrders.length;
  const pending = myStoreOrders.filter(order => order.status === "pending").length;
  const paidTotal = paidOrders.reduce((sum, order) => sum + Number(order.amount_uzs || 0), 0);
  if ($("#purchaseSummaryPaid")) $("#purchaseSummaryPaid").textContent = `${paid} ta tasdiqlangan`;
  if ($("#purchaseSummaryTotal")) $("#purchaseSummaryTotal").textContent = `${storeFormatPrice(paidTotal)} sarflangan`;
  if ($("#purchaseCount")) $("#purchaseCount").textContent = String(total);
  if ($("#purchasePaidCount")) $("#purchasePaidCount").textContent = String(paid);
  if ($("#purchasePendingCount")) $("#purchasePendingCount").textContent = String(pending);
  const statusFilter = $("#purchaseStatusFilter")?.value || "all";
  const visibleOrders = myStoreOrders.filter(order => statusFilter === "all" || order.status === statusFilter);
  if (!total) {
    grid.innerHTML = `<div class="panel purchase-empty"><div class="purchase-icon">▤</div><h3>${storeText("noOrders")}</h3><p>Do‘kondan birinchi qo‘llanma yoki materialingizni tanlang.</p><a class="primary-button" href="#store">${storeText("title")}</a></div>`;
    return;
  }
  if (!visibleOrders.length) {
    grid.innerHTML = `<div class="panel purchase-empty"><div class="purchase-icon">⌕</div><h3>Bu holatda xaridlar yo‘q</h3><p>Boshqa filtrni tanlang yoki barcha xaridlarni ko‘ring.</p></div>`;
    return;
  }
  grid.innerHTML = visibleOrders.map(order => {
    const paidOrder = order.status === "paid";
    const statusText = paidOrder ? storeText("paid") : order.status === "pending" ? storeText("pending") : storeText("failed");
    const date = new Date(order.created_at).toLocaleDateString(({uz:"uz-UZ",en:"en-GB",ru:"ru-RU",tr:"tr-TR"})[activeLanguage] || "uz-UZ");
    return `<article class="panel purchase-order-card">
      <div class="purchase-order-art"><span>✦</span><small>SEVENED</small></div>
      <div class="purchase-order-copy"><span class="purchase-order-kicker">RAQAMLI MAHSULOT</span><h3>${escapeHTML(order.product_title || "SEVENED material")}</h3><p>Buyurtma: #${escapeHTML(String(order.id).slice(0,8).toUpperCase())} · ${date}</p><strong>${storeFormatPrice(order.amount_uzs)}</strong></div>
      <div class="purchase-order-actions"><span class="purchase-order-status ${paidOrder?"is-paid":order.status==="pending"?"is-pending":"is-failed"}">${escapeHTML(statusText)}</span>
      ${paidOrder
        ? `<button class="primary-button" type="button" data-store-download="${order.id}">${storeText("download")}</button>`
        : order.status === "pending"
          ? `<button class="primary-button" type="button" data-store-resume="${order.product_id}">${storeText("resume")}</button>`
          : ""}
      </div>
    </article>`;
  }).join("");
}

async function downloadStorePurchase(orderId, button) {
  if (!currentUser) return;
  if (button) { button.disabled = true; button.textContent = storeText("downloading"); }
  try {
    const { data, error } = await supabaseClient.functions.invoke("create-store-download", {
      body: { order_id: orderId }
    });
    if (error) throw new Error(error.message || storeText("downloadError"));
    const url = data?.download_url;
    if (!url) throw new Error(storeText("downloadError"));
    const safe = new URL(url);
    if (safe.protocol !== "https:" || !safe.hostname.endsWith("supabase.co")) throw new Error("Invalid protected download URL.");
    window.open(safe.href, "_blank", "noopener,noreferrer");
  } catch (error) {
    console.error("Store download failed:", error);
    showMessage(storeText("downloadError") + (error.message || ""));
  } finally {
    if (button) { button.disabled = false; button.textContent = storeText("download"); }
  }
}

async function handleStorePaymentReturn() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("store_payment") !== "return") return;
  const orderId = params.get("order_id") || "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) {
    showMessage(storeText("failed"));
    return;
  }
  showPage("purchases", false);
  if (!currentUser) { showMessage(storeText("signIn")); return; }
  let matched = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    await loadMyStoreOrders();
    matched = myStoreOrders.find(order => order.id === orderId);
    if (matched?.status === "paid" || matched?.status === "failed") break;
    if (attempt < 4) await new Promise(resolve => setTimeout(resolve, 1600));
  }
  if (matched?.status === "paid") showMessage(storeText("paid"));
  else if (matched?.status === "pending") showMessage(storeText("pending"));
  else showMessage(storeText("failed"));
  const cleanUrl = new URL(window.location.href);
  cleanUrl.searchParams.delete("store_payment");
  cleanUrl.searchParams.delete("order_id");
  history.replaceState(null, "", cleanUrl.pathname + cleanUrl.hash);
}

function initializeStoreUI() {
  if ($("#storeProductForm")?.dataset.bound) return;
  const form = $("#storeProductForm");
  if (form) {
    form.dataset.bound = "true";
    form.addEventListener("submit", createStoreProduct);
  }
  $("#storeSearch")?.addEventListener("input", renderStoreProducts);
  $("#storeCategoryFilter")?.addEventListener("change", renderStoreProducts);
  $("#purchaseStatusFilter")?.addEventListener("change", renderMyStoreOrders);
  $("#refreshPurchases")?.addEventListener("click", async () => {
    const button = $("#refreshPurchases");
    if (button) { button.disabled = true; button.textContent = "Yuklanmoqda..."; }
    try { await loadMyStoreOrders(); }
    finally { if (button) { button.disabled = false; button.textContent = "↻ Yangilash"; } }
  });
  $("#storeProductsGrid")?.addEventListener("click", async event => {
    const buy = event.target.closest("[data-store-buy]");
    if (buy) { await beginStorePurchase(buy.dataset.storeBuy, buy); return; }
    const toggle = event.target.closest("[data-store-toggle]");
    if (toggle) await toggleStoreProduct(toggle.dataset.storeToggle, toggle.dataset.active !== "true");
  });
  $("#purchaseHistoryGrid")?.addEventListener("click", async event => {
    const download = event.target.closest("[data-store-download]");
    if (download) { await downloadStorePurchase(download.dataset.storeDownload, download); return; }
    const resume = event.target.closest("[data-store-resume]");
    if (resume) await beginStorePurchase(resume.dataset.storeResume, resume);
  });
  $("#storeAdminPanel")?.classList.toggle("hidden", !isCurrentUserAdmin());
  applyStoreLanguage();
}

// ======================================================
// SEVENED INVENTORY — personal wardrobe and equipment
// ======================================================
const inventoryCatalog = [{"id":"cap-sevened","category":"headwear","slot":"headwear","image":"assets/inventory/cap-sevened-3d.png","names":{"uz":"SEVENED kepka","en":"SEVENED cap","ru":"Кепка SEVENED","tr":"SEVENED şapkası"},"rarity":"rare","freeForAll":false},{"id":"academic-cap","category":"headwear","slot":"headwear","image":"assets/inventory/academic-cap-3d.png","names":{"uz":"Akademik qalpoq","en":"Graduation cap","ru":"Академическая шапочка","tr":"Mezuniyet kepi"},"rarity":"epic","freeForAll":false},{"id":"royal-crown","category":"headwear","slot":"headwear","image":"assets/inventory/royal-crown-3d.png","names":{"uz":"Toj","en":"Crown","ru":"Корона","tr":"Taç"},"rarity":"legendary","freeForAll":false},{"id":"winter-beanie","category":"headwear","slot":"headwear","image":"assets/inventory/winter-beanie-3d.png","names":{"uz":"Qishki shapka","en":"Winter beanie","ru":"Зимняя шапка","tr":"Kışlık bere"},"rarity":"common","freeForAll":false},{"id":"beret","category":"headwear","slot":"headwear","image":"assets/inventory/beret-3d.png","names":{"uz":"Beret","en":"Beret","ru":"Берет","tr":"Bere"},"rarity":"common","freeForAll":false},{"id":"cowboy-hat","category":"headwear","slot":"headwear","image":"assets/inventory/cowboy-hat-3d.png","names":{"uz":"Kovboy shapkasi","en":"Cowboy hat","ru":"Ковбойская шляпа","tr":"Kovboy şapkası"},"rarity":"rare","freeForAll":false},{"id":"bucket-hat","category":"headwear","slot":"headwear","image":"assets/inventory/bucket-hat-3d.png","names":{"uz":"Bucket kepka","en":"Bucket hat","ru":"Панама","tr":"Bucket şapka"},"rarity":"common","freeForAll":false},{"id":"classic-glasses","category":"glasses","slot":"eyewear","image":"assets/inventory/classic-glasses-3d.png","names":{"uz":"Klassik ko‘zoynak","en":"Classic glasses","ru":"Классические очки","tr":"Klasik gözlük"},"rarity":"common","freeForAll":false},{"id":"sun-glasses","category":"glasses","slot":"eyewear","image":"assets/inventory/sun-glasses-3d.png","names":{"uz":"Quyosh ko‘zoynagi","en":"Sunglasses","ru":"Солнцезащитные очки","tr":"Güneş gözlüğü"},"rarity":"common","freeForAll":false},{"id":"sport-glasses","category":"glasses","slot":"eyewear","image":"assets/inventory/sport-glasses-3d.png","names":{"uz":"Sport ko‘zoynak","en":"Sport glasses","ru":"Спортивные очки","tr":"Spor gözlüğü"},"rarity":"rare","freeForAll":false},{"id":"cyber-glasses","category":"glasses","slot":"eyewear","image":"assets/inventory/cyber-glasses-3d.png","names":{"uz":"Kiber ko‘zoynak","en":"Cyber glasses","ru":"Кибер-очки","tr":"Siber gözlük"},"rarity":"epic","freeForAll":false},{"id":"aviator-glasses","category":"glasses","slot":"eyewear","image":"assets/inventory/aviator-glasses-3d.png","names":{"uz":"Aviator ko‘zoynak","en":"Aviator glasses","ru":"Очки-авиаторы","tr":"Pilot gözlüğü"},"rarity":"rare","freeForAll":false},{"id":"academy-jacket","category":"clothing","slot":"outfit","image":"assets/inventory/academy-jacket-3d.png","names":{"uz":"Akademik kiyim","en":"Academy jacket","ru":"Академическая куртка","tr":"Akademi ceketi"},"rarity":"epic","freeForAll":false},{"id":"sevened-hoodie","category":"clothing","slot":"outfit","image":"assets/inventory/sevened-hoodie-3d.png","names":{"uz":"SEVENED xudi","en":"SEVENED hoodie","ru":"Худи SEVENED","tr":"SEVENED kapüşonlu"},"rarity":"rare","freeForAll":false},{"id":"classic-suit","category":"clothing","slot":"outfit","image":"assets/inventory/classic-suit-3d.png","names":{"uz":"Klassik kostyum","en":"Classic suit","ru":"Классический костюм","tr":"Klasik takım elbise"},"rarity":"epic","freeForAll":false},{"id":"academic-robe","category":"clothing","slot":"outfit","image":"assets/inventory/academic-robe-3d.png","names":{"uz":"Akademik mantiya","en":"Academic robe","ru":"Академическая мантия","tr":"Akademik cübbe"},"rarity":"legendary","freeForAll":false},{"id":"winter-coat","category":"clothing","slot":"outfit","image":"assets/inventory/winter-coat-3d.png","names":{"uz":"Qishki palto","en":"Winter coat","ru":"Зимнее пальто","tr":"Kışlık kaban"},"rarity":"rare","freeForAll":false},{"id":"sport-top","category":"clothing","slot":"outfit","image":"assets/inventory/sport-top-3d.png","names":{"uz":"Sport kiyim","en":"Sports top","ru":"Спортивная форма","tr":"Spor üstü"},"rarity":"common","freeForAll":false},{"id":"cargo-pants","category":"bottoms","slot":"bottoms","image":"assets/inventory/cargo-pants-3d.png","names":{"uz":"Cargo shim","en":"Cargo pants","ru":"Карго-брюки","tr":"Kargo pantolon"},"rarity":"common","freeForAll":false},{"id":"jogger-pants","category":"bottoms","slot":"bottoms","image":"assets/inventory/jogger-pants-3d.png","names":{"uz":"Jogger shim","en":"Jogger pants","ru":"Джоггеры","tr":"Jogger pantolon"},"rarity":"common","freeForAll":false},{"id":"sneakers","category":"footwear","slot":"footwear","image":"assets/inventory/sneakers-3d.png","names":{"uz":"SEVENED krossovka","en":"SEVENED sneakers","ru":"Кроссовки SEVENED","tr":"SEVENED spor ayakkabı"},"rarity":"rare","freeForAll":false},{"id":"high-top-boots","category":"footwear","slot":"footwear","image":"assets/inventory/high-top-boots-3d.png","names":{"uz":"Baland qo‘njli oyoq kiyim","en":"High-top boots","ru":"Высокие ботинки","tr":"Bilekli bot"},"rarity":"rare","freeForAll":false},{"id":"academy-scarf","category":"accessories","slot":"neck","image":"assets/inventory/academy-scarf-3d.png","names":{"uz":"Akademik sharf","en":"Academy scarf","ru":"Академический шарф","tr":"Akademi atkısı"},"rarity":"common","freeForAll":true},{"id":"sevened-badge","category":"accessories","slot":"badge","image":"assets/inventory/academy-medal-3d.png","names":{"uz":"SEVENED nishoni","en":"SEVENED badge","ru":"Значок SEVENED","tr":"SEVENED rozeti"},"rarity":"rare","freeForAll":true},{"id":"glow-wings","category":"effects","slot":"wings","image":"assets/inventory/glow-wings-3d.png","names":{"uz":"Neon qanotlar","en":"Neon wings","ru":"Неоновые крылья","tr":"Neon kanatlar"},"rarity":"legendary","freeForAll":false},{"id":"blue-aura","category":"effects","slot":"aura","image":"assets/inventory/blue-aura-3d.png","names":{"uz":"Ko‘k aura","en":"Blue aura","ru":"Синяя аура","tr":"Mavi aura"},"rarity":"epic","freeForAll":false},{"id":"gold-spark","category":"effects","slot":"effect","image":"assets/inventory/gold-spark-3d.png","names":{"uz":"Oltin yaltirash","en":"Golden sparkle","ru":"Золотое сияние","tr":"Altın parıltı"},"rarity":"rare","freeForAll":false},{"id":"snow-effect","category":"effects","slot":"effect","image":"assets/inventory/snow-effect-3d.png","names":{"uz":"Qor effekti","en":"Snow effect","ru":"Эффект снега","tr":"Kar efekti"},"rarity":"rare","freeForAll":false}];
const inventoryCategories = {
  uz: {all:"Barchasi",headwear:"Bosh kiyim",glasses:"Ko‘zoynak",clothing:"Kiyimlar",bottoms:"Pastki kiyim",footwear:"Oyoq kiyim",accessories:"Aksessuarlar",effects:"Effektlar",owned:"Egalikda",locked:"Qulflangan",equipped:"Kiyilgan",free:"Bepul",wear:"Kiyish",remove:"Yechish",pending:"Narxi belgilanmoqda",adminFree:"Admin uchun bepul",noItems:"Bu kategoriyada buyum topilmadi",priceNote:"Oddiy foydalanuvchilar uchun faqat 2 ta aksessuar bepul. Qolgan aksessuarlar pullik bo‘ladi; narxlar to‘lov ishga tushishidan oldin e’lon qilinadi. Admin barcha buyumlarni bepul kiyadi.",signIn:"Inventarni saqlash uchun profilingizga kiring.",schema:"Inventarni saqlash uchun Supabase inventar migratsiyasini qo‘llang.",saveError:"Inventar holatini saqlab bo‘lmadi. Supabase sozlamalarini tekshiring.",selected:"Tanlangan",human:"Odam (Avatar)",equippedTitle:"Hozirgi uslub",allItems:"Mening buyumlarim",empty:"Hozircha buyum tanlanmagan.",description:"Ushbu buyumni qahramoningizga kiyishingiz mumkin."},
  en: {all:"All",headwear:"Headwear",glasses:"Glasses",clothing:"Clothing",bottoms:"Bottoms",footwear:"Footwear",accessories:"Accessories",effects:"Effects",owned:"Owned",locked:"Locked",equipped:"Equipped",free:"Free",wear:"Wear",remove:"Remove",pending:"Price coming soon",adminFree:"Free for admin",noItems:"No items in this category",priceNote:"Only two accessories are free for regular users. Other accessories will be paid; prices will be announced before checkout goes live. The admin can equip every item for free.",signIn:"Sign in to save your inventory.",schema:"Apply the Supabase inventory migration to save your equipment.",saveError:"Could not save the inventory state. Check Supabase settings.",selected:"Selected",human:"Human avatar",equippedTitle:"Current look",allItems:"My items",empty:"No items equipped yet.",description:"Equip this item on your character."},
  ru: {all:"Все",headwear:"Головные уборы",glasses:"Очки",clothing:"Одежда",bottoms:"Нижняя одежда",footwear:"Обувь",accessories:"Аксессуары",effects:"Эффекты",owned:"Есть",locked:"Закрыто",equipped:"Надето",free:"Бесплатно",wear:"Надеть",remove:"Снять",pending:"Цена уточняется",adminFree:"Бесплатно для администратора",noItems:"В этой категории нет предметов",priceNote:"Для обычных пользователей бесплатны только два аксессуара. Остальные аксессуары будут платными; цены объявим до запуска оплаты. Администратор может использовать всё бесплатно.",signIn:"Войдите, чтобы сохранить инвентарь.",schema:"Примените миграцию инвентаря Supabase для сохранения предметов.",saveError:"Не удалось сохранить инвентарь. Проверьте настройки Supabase.",selected:"Выбрано",human:"Человек (аватар)",equippedTitle:"Текущий образ",allItems:"Мои предметы",empty:"Пока ничего не надето.",description:"Наденьте этот предмет на персонажа."},
  tr: {all:"Tümü",headwear:"Başlıklar",glasses:"Gözlükler",clothing:"Kıyafetler",bottoms:"Alt giyim",footwear:"Ayakkabılar",accessories:"Aksesuarlar",effects:"Efektler",owned:"Sahip",locked:"Kilitli",equipped:"Takılı",free:"Ücretsiz",wear:"Giy",remove:"Çıkar",pending:"Fiyat yakında",adminFree:"Yönetici için ücretsiz",noItems:"Bu kategoride ürün yok",priceNote:"Normal kullanıcılar için yalnızca iki aksesuar ücretsizdir. Diğer aksesuarlar ücretli olacaktır; fiyatlar ödeme açılmadan önce duyurulur. Yönetici tüm ürünleri ücretsiz kullanabilir.",signIn:"Envanterinizi kaydetmek için giriş yapın.",schema:"Ekipmanları kaydetmek için Supabase envanter geçişini uygulayın.",saveError:"Envanter kaydedilemedi. Supabase ayarlarını kontrol edin.",selected:"Seçildi",human:"İnsan avatarı",equippedTitle:"Mevcut görünüm",allItems:"Eşyalarım",empty:"Henüz eşya takılmadı.",description:"Bu ürünü karakterinize takabilirsiniz."}
};
let inventoryActiveCategory = "headwear";
let inventorySelectedItem = "cap-sevened";
let inventoryOwnedItems = new Set();
let inventoryEquipment = {};
let inventorySchemaReady = false;

function invText(key) { return (inventoryCategories[activeLanguage] || inventoryCategories.uz)[key] || inventoryCategories.uz[key] || key; }
function invName(item) { return item.names[activeLanguage] || item.names.uz; }
function inventoryIsOwned(item) {
  return isCurrentUserAdmin() || item.freeForAll === true || inventoryOwnedItems.has(item.id);
}
function inventoryEquipped(item) { return inventoryEquipment[item.slot] === item.id; }
function currentCharacterImage() {
  const char = assistantAnimalCatalog.find(x => x.id === activeAssistantAnimal) || assistantAnimalCatalog[0];
  return char.image;
}
function applyInventoryLanguage() {
  const values = {
    inventoryPageTitle: activeLanguage === "en" ? "Inventory" : activeLanguage === "ru" ? "Инвентарь" : activeLanguage === "tr" ? "Envanter" : "Inventar",
    inventoryPageSubtitle: activeLanguage === "en" ? "Customize your companion and create your own style." : activeLanguage === "ru" ? "Настройте своего помощника и создайте собственный стиль." : activeLanguage === "tr" ? "Yardımcınızı kişiselleştirin ve kendi tarzınızı oluşturun." : "Yordamchi qahramoningizni sozlang va o‘z uslubingizni yarating.",
    inventoryPreviewLabel: activeLanguage === "en" ? "Your character" : activeLanguage === "ru" ? "Ваш персонаж" : activeLanguage === "tr" ? "Karakteriniz" : "Sizning qahramoningiz",
    inventoryHelpersLabel: activeLanguage === "en" ? "Companions" : activeLanguage === "ru" ? "Помощники" : activeLanguage === "tr" ? "Yardımcı karakterler" : "Yordamchi qahramonlar",
    inventoryCurrentLookTitle: invText("equippedTitle"), inventoryCatalogTitle: invText("allItems"),
    inventoryCatalogSubtitle: activeLanguage === "en" ? "3D items — choose and equip your character." : activeLanguage === "ru" ? "3D-предметы — выбирайте и надевайте на персонажа." : activeLanguage === "tr" ? "3D eşyalar — seçin ve karakterinize giydirin." : "3D buyumlar — tanlang va qahramoningizga kiydiring.",
    inventoryAdminPill: activeLanguage === "en" ? "♛ Administrator — all items are free" : activeLanguage === "ru" ? "♛ Администратор — все предметы бесплатны" : activeLanguage === "tr" ? "♛ Yönetici — tüm ürünler ücretsiz" : "♛ Administrator — barcha buyumlar bepul",
    inventoryDetailTip: activeLanguage === "en" ? "Items are saved separately for each character. Only one item can be equipped in each slot." : activeLanguage === "ru" ? "Предметы сохраняются отдельно для каждого персонажа. В каждом слоте можно носить один предмет." : activeLanguage === "tr" ? "Eşyalar her karakter için ayrı kaydedilir. Her yuvaya yalnızca bir eşya takılabilir." : "Buyumlar tanlangan qahramon bo‘yicha saqlanadi. Bir slotda faqat bitta buyum kiyiladi.",
    inventorySaveButton: activeLanguage === "en" ? "▣ Save" : activeLanguage === "ru" ? "▣ Сохранить" : activeLanguage === "tr" ? "▣ Kaydet" : "▣ Saqlash",
    inventoryClearAllButton: activeLanguage === "en" ? "▤ Remove all" : activeLanguage === "ru" ? "▤ Снять всё" : activeLanguage === "tr" ? "▤ Tümünü çıkar" : "▤ Barchasini yechish"
  };
  Object.entries(values).forEach(([id,value]) => { const el=document.getElementById(id); if(el) el.textContent=value; });
  const search=document.getElementById("inventorySearch"); if(search) search.placeholder=activeLanguage==="en"?"Search items...":activeLanguage==="ru"?"Поиск предметов...":activeLanguage==="tr"?"Eşya ara...":"Buyum qidirish...";
  const note=document.getElementById("inventoryCatalogNote"); if(note) note.textContent=invText("priceNote");
  const filter=document.getElementById("inventoryOwnershipFilter"); if(filter){ const opts=filter.options; opts[0].text=invText("all");opts[1].text=invText("owned");opts[2].text=invText("locked");opts[3].text=invText("equipped"); }
  const tabMap={all:"all",headwear:"headwear",glasses:"glasses",clothing:"clothing",footwear:"footwear",accessories:"accessories",effects:"effects"};
  const categoryIcons = {
    headwear:"assets/inventory/cap-sevened-3d.png",
    glasses:"assets/inventory/classic-glasses-3d.png",
    clothing:"assets/inventory/sevened-hoodie-3d.png",
    footwear:"assets/inventory/sneakers-3d.png",
    accessories:"assets/inventory/academy-scarf-3d.png",
    effects:"assets/inventory/blue-aura-3d.png",
    all:"assets/icons3d/info.png"
  };
  document.querySelectorAll("[data-inventory-category]").forEach(btn=>{
    const key=tabMap[btn.dataset.inventoryCategory];
    if(key){
      const icon=categoryIcons[key]||categoryIcons.all;
      btn.innerHTML=`<img class="inventory-category-3d-icon" src="${icon}" alt="" aria-hidden="true"><span>${invText(key)}</span>`;
    }
  });
  renderInventory();
}

function renderInventoryCharacterSwitcher() {
  const wrap = document.getElementById("inventoryCharacterSwitcher");
  if (!wrap) return;
  const t = translations[activeLanguage] || translations.uz;
  wrap.innerHTML = assistantAnimalCatalog.map(animal => {
    const active = animal.id === activeAssistantAnimal;
    const owned = assistantOwnedAnimals.has(animal.id) || isCurrentUserAdmin();
    const title = t.animalNames[animal.id] || animal.id;
    const price = Number(animal.price || 0);
    const status = active
      ? (activeLanguage === "en" ? "Selected" : activeLanguage === "ru" ? "Выбрано" : activeLanguage === "tr" ? "Seçildi" : "Tanlangan")
      : owned
        ? (isCurrentUserAdmin() && !assistantOwnedAnimals.has(animal.id) ? invText("adminFree") : invText("owned"))
        : `${price.toLocaleString("uz-UZ")} so‘m`;
    const action = owned
      ? `<button class="inventory-character-choice ${active ? "active" : ""}" type="button" data-inventory-character="${animal.id}" title="${escapeHTML(title)}"><img src="${animal.image}" alt="" draggable="false"/><span>${escapeHTML(title)}</span><small>${escapeHTML(status)}</small></button>`
      : `<button class="inventory-character-choice is-locked" type="button" data-inventory-animal-buy="${animal.id}" title="${escapeHTML(title)}"><img src="${animal.image}" alt="" draggable="false"/><span>${escapeHTML(title)}</span><small class="inventory-character-price">${escapeHTML(status)}</small></button>`;
    return action;
  }).join("");
}
function renderInventoryGrid() {
  const grid=document.getElementById("inventoryItemsGrid"); if(!grid) return;
  const query=(document.getElementById("inventorySearch")?.value||"").trim().toLocaleLowerCase();
  const filter=document.getElementById("inventoryOwnershipFilter")?.value||"all";
  const list=inventoryCatalog.filter(item=>{
    const owned=inventoryIsOwned(item), equipped=inventoryEquipped(item);
    const matchesCategory=inventoryActiveCategory==="all"||(inventoryActiveCategory==="clothing"?(item.category==="clothing"||item.category==="bottoms"):item.category===inventoryActiveCategory);
    const matchesQuery=!query||invName(item).toLocaleLowerCase().includes(query)||item.id.includes(query);
    const matchesFilter=filter==="all"||(filter==="owned"&&owned)||(filter==="locked"&&!owned)||(filter==="equipped"&&equipped);
    return matchesCategory&&matchesQuery&&matchesFilter;
  });
  const count=document.getElementById("inventoryItemCount"); if(count) count.textContent=`${list.length} / ${inventoryCatalog.length}`;
  const heading=document.getElementById("inventoryCatalogTitle");
  if(heading){
    const headingKey=inventoryActiveCategory==="all"?"allItems":inventoryActiveCategory;
    heading.textContent=invText(headingKey);
  }
  const empty=document.getElementById("inventoryEmpty"); if(empty) empty.classList.toggle("hidden",list.length>0);
  grid.innerHTML=list.map(item=>{
    const owned=inventoryIsOwned(item), equipped=inventoryEquipped(item), selected=item.id===inventorySelectedItem;
    const label = equipped
      ? invText("equipped")
      : isCurrentUserAdmin()
        ? invText("adminFree")
        : item.freeForAll
          ? invText("free")
          : owned
            ? invText("owned")
            : invText("pending");
    return `<button type="button" class="inventory-item-card ${selected?"selected":""} ${equipped?"equipped":""} ${owned?"":"locked"}" data-inventory-item="${item.id}" aria-pressed="${selected}">
      ${equipped?'<span class="inventory-check">✓</span>':'<span class="inventory-rarity-dot"></span>'}
      <span class="inventory-item-thumb"><img src="${item.image}" alt="" loading="lazy"/></span>
      <strong class="inventory-item-name">${escapeHTML(invName(item))}</strong>
      <span class="inventory-item-state">${escapeHTML(label)}</span>
    </button>`;
  }).join("");
}

function renderInventoryDetail() {
  const item=inventoryCatalog.find(x=>x.id===inventorySelectedItem)||inventoryCatalog[0]; if(!item) return;
  const owned=inventoryIsOwned(item), equipped=inventoryEquipped(item), admin=isCurrentUserAdmin();
  const name=invName(item);
  document.getElementById("inventoryDetailArt").innerHTML=`<img src="${item.image}" alt="${escapeHTML(name)}"/>`;
  document.getElementById("inventoryDetailCategory").textContent=invText(item.category);
  document.getElementById("inventoryDetailName").textContent=name;
  document.getElementById("inventoryDetailDescription").textContent=invText("description");
  document.getElementById("inventoryDetailRarity").textContent=({common:activeLanguage==="en"?"Common":activeLanguage==="ru"?"Обычный":activeLanguage==="tr"?"Sıradan":"Oddiy",rare:activeLanguage==="en"?"Rare":activeLanguage==="ru"?"Редкий":activeLanguage==="tr"?"Nadir":"Noyob",epic:activeLanguage==="en"?"Epic":activeLanguage==="ru"?"Эпический":activeLanguage==="tr"?"Destansı":"Epik",legendary:activeLanguage==="en"?"Legendary":activeLanguage==="ru"?"Легендарный":activeLanguage==="tr"?"Efsanevi":"Afsonaviy"})[item.rarity];
  document.getElementById("inventoryDetailPrice").textContent = admin
    ? invText("adminFree")
    : item.freeForAll
      ? invText("free")
      : owned
        ? invText("owned")
        : invText("pending");
  const action=document.getElementById("inventoryItemAction");
  action.disabled=!owned || equipped;
  action.textContent=owned?(equipped?invText("equipped"):invText("wear")):invText("pending");
  action.dataset.itemId=item.id;
  const removeAction=document.getElementById("inventoryRemoveAction");
  if(removeAction){
    removeAction.textContent=invText("remove");
    removeAction.disabled=!equipped;
    removeAction.dataset.itemId=item.id;
    removeAction.classList.toggle("hidden",!equipped);
  }
  const status=document.getElementById("inventoryDetailStatus");
  status.textContent=owned?"":invText("pending");
}

function renderInventory() {
  const section=document.getElementById("inventory"); if(!section) return;
  const avatar=document.getElementById("inventoryAvatarImage");
  if(avatar){avatar.src=currentCharacterImage();const t=translations[activeLanguage]||translations.uz;avatar.alt=(t.animalNames[activeAssistantAnimal]||invText("human"))+" SEVENED 3D";}
  const charName=document.getElementById("inventoryCharacterName");
  if(charName){const t=translations[activeLanguage]||translations.uz;charName.textContent=t.animalNames[activeAssistantAnimal]||invText("human");}
  document.getElementById("inventoryCharacterState").textContent=invText("selected");
  document.getElementById("inventoryAdminPill")?.classList.toggle("hidden",!isCurrentUserAdmin());
  renderInventoryCharacterSwitcher(); renderInventoryGrid(); renderInventoryDetail(); renderInventoryEquipmentSummary(); renderInventoryAvatarWearables(); renderInventorySlotRail();
  // The inventory is rendered as a real Three.js scene when the engine is available.
  // The PNG avatar remains as a safe fallback for browsers without WebGL/CDN access.
  if (window.SEVENED3DAvatar) {
    window.SEVENED3DAvatar.update({ characterId: activeAssistantAnimal, equipment: { ...inventoryEquipment } });
  }
}

function renderInventoryAvatarWearables() {
  const layer = document.getElementById("inventoryAvatarWearables");
  if (!layer) return;
  const overlayBySlot = {
    headwear: "hat",
    eyewear: "glasses",
    outfit: "outfit",
    bottoms: "bottoms",
    footwear: "footwear",
    bag: "bag",
    neck: "neck",
    wrist: "wrist",
    medal: "medal",
    badge: "badge",
    earwear: "headphones",
    wings: "wings",
    aura: "aura",
    effect: "effect"
  };
  const equipped = Object.entries(inventoryEquipment)
    .map(([slot, itemId]) => ({ slot, item: inventoryCatalog.find(item => item.id === itemId) }))
    .filter(entry => entry.item && overlayBySlot[entry.slot]);
  layer.innerHTML = equipped.map(({slot, item}) => `
    <img class="inventory-wearable-layer wearable-${overlayBySlot[slot]}"
      src="${item.image}" alt="${escapeHTML(invName(item))}" title="${escapeHTML(invName(item))}"
      draggable="false" />
  `).join("");
}
function renderInventorySlotRail() {
  const rail = document.getElementById("inventorySlotRail");
  if (!rail) return;
  const shortcuts = [
    {category:"headwear", label:"Bosh kiyim", icon:"🎓", ids:["cap-sevened","academic-cap","royal-crown","winter-beanie","beret","cowboy-hat","bucket-hat"]},
    {category:"glasses", label:"Ko‘zoynak", icon:"🕶", ids:["classic-glasses","sun-glasses","sport-glasses","cyber-glasses","aviator-glasses"]},
    {category:"clothing", label:"Kiyimlar", icon:"🧥", ids:["sevened-hoodie","academy-jacket","classic-suit","academic-robe","winter-coat","sport-top","cargo-pants","jogger-pants"]},
    {category:"footwear", label:"Oyoq kiyim", icon:"👟", ids:["sneakers","high-top-boots"]},
    {category:"accessories", label:"Aksessuarlar", icon:"🎖", ids:["academy-scarf","sevened-badge"]},
    {category:"effects", label:"Effektlar", icon:"✨", ids:["blue-aura","glow-wings"]}
  ];
  rail.innerHTML = shortcuts.map(entry => {
    const equipped = Object.values(inventoryEquipment).find(id => entry.ids.includes(id));
    const item = equipped ? inventoryCatalog.find(x => x.id === equipped) : null;
    const image = item?.image || inventoryCatalog.find(x => entry.ids.includes(x.id))?.image;
    return `<button type="button" class="inventory-slot-shortcut ${inventoryActiveCategory===entry.category?"active":""} ${equipped?"has-item":""}" data-inventory-rail-category="${entry.category}" title="${entry.label}">
      ${image ? `<img src="${image}" alt="" draggable="false"/>` : `<span>${entry.icon}</span>`}
      ${equipped?'<i aria-hidden="true">✓</i>':""}
    </button>`;
  }).join("");
}

function renderInventoryEquipmentSummary() {
  const list=document.getElementById("inventoryEquippedList"); if(!list) return;
  const equippedItems=Object.values(inventoryEquipment).map(id=>inventoryCatalog.find(x=>x.id===id)).filter(Boolean);
  const count=document.getElementById("inventoryEquippedCount"); if(count) count.textContent=String(equippedItems.length);
  if(!equippedItems.length){list.innerHTML=`<span class="inventory-empty-equipped">${invText("empty")}</span>`;return;}
  list.innerHTML=equippedItems.map(item=>`<span class="inventory-equipped-chip"><img src="${item.image}" alt=""/>${escapeHTML(invName(item))}</span>`).join("");
}

async function loadInventoryState() {
  inventoryEquipment={}; inventoryOwnedItems=new Set();
  if(!currentUser){inventorySchemaReady=false;renderInventory();return;}
  const userId=currentUser.id;
  const [ownedResult,equippedResult]=await Promise.all([
    supabaseClient.from("user_inventory_items").select("item_id").eq("user_id",userId),
    supabaseClient.from("user_inventory_equipment").select("slot,item_id").eq("user_id",userId).eq("character_id",activeAssistantAnimal)
  ]);
  if(!currentUser||currentUser.id!==userId)return;
  if(ownedResult.error||equippedResult.error){inventorySchemaReady=false;console.warn("Inventory schema is not ready:",ownedResult.error||equippedResult.error);renderInventory();const status=document.getElementById("inventoryDetailStatus");if(status)status.textContent=invText("schema");return;}
  inventorySchemaReady=true;
  inventoryOwnedItems=new Set((ownedResult.data||[]).map(row=>row.item_id));
  inventoryEquipment=Object.fromEntries((equippedResult.data||[]).map(row=>[row.slot,row.item_id]));
  renderInventory();
}

async function toggleInventoryItem(itemId) {
  const item=inventoryCatalog.find(x=>x.id===itemId); if(!item)return;
  const detailStatus=document.getElementById("inventoryDetailStatus");
  if(!currentUser){if(detailStatus)detailStatus.textContent=invText("signIn");return;}
  if(!inventorySchemaReady){if(detailStatus)detailStatus.textContent=invText("schema");return;}
  if(!inventoryIsOwned(item)){if(detailStatus)detailStatus.textContent=invText("pending");return;}
  const wasEquipped=inventoryEquipped(item);
  const old=inventoryEquipment[item.slot];
  if(wasEquipped) delete inventoryEquipment[item.slot]; else inventoryEquipment[item.slot]=item.id;
  renderInventory();
  let result;
  if(wasEquipped){
    result=await supabaseClient.from("user_inventory_equipment").delete().eq("user_id",currentUser.id).eq("character_id",activeAssistantAnimal).eq("slot",item.slot);
  } else {
    result=await supabaseClient.from("user_inventory_equipment").upsert({user_id:currentUser.id,character_id:activeAssistantAnimal,slot:item.slot,item_id:item.id,updated_at:new Date().toISOString()},{onConflict:"user_id,character_id,slot"});
  }
  if(result.error){if(old)inventoryEquipment[item.slot]=old;else delete inventoryEquipment[item.slot];renderInventory();if(detailStatus)detailStatus.textContent=invText("saveError");console.error("Inventory save failed:",result.error);}
}

async function clearAllInventoryEquipment() {
  const status = document.getElementById("inventoryCharacterStatus");
  if (!currentUser) { if (status) status.textContent = invText("signIn"); return; }
  if (!inventorySchemaReady) { if (status) status.textContent = invText("schema"); return; }
  const previous = {...inventoryEquipment};
  inventoryEquipment = {};
  renderInventory();
  const { error } = await supabaseClient
    .from("user_inventory_equipment")
    .delete()
    .eq("user_id", currentUser.id)
    .eq("character_id", activeAssistantAnimal);
  if (error) {
    inventoryEquipment = previous;
    renderInventory();
    if (status) status.textContent = invText("saveError");
    console.error("Could not clear equipped items:", error);
    return;
  }
  if (status) status.textContent = activeLanguage==="en" ? "All items removed." : activeLanguage==="ru" ? "Все предметы сняты." : activeLanguage==="tr" ? "Tüm eşyalar çıkarıldı." : "Barcha buyumlar yechildi.";
}

async function saveInventorySelection() {
  const status = document.getElementById("inventoryCharacterStatus");
  if (!currentUser) { if (status) status.textContent = invText("signIn"); return; }
  if (!inventorySchemaReady) { if (status) status.textContent = invText("schema"); return; }
  // Equipment is persisted immediately on every equip/unequip action.
  if (status) status.textContent = activeLanguage==="en" ? "Your style is saved to your profile." : activeLanguage==="ru" ? "Ваш образ сохранён в профиле." : activeLanguage==="tr" ? "Tarzınız profilinize kaydedildi." : "Tanlangan uslub profilingizda saqlandi.";
}

function initializeInventoryUI() {
  const grid=document.getElementById("inventoryItemsGrid");
  if(!grid||grid.dataset.bound)return;
  grid.dataset.bound="true";
  const setCategory = category => {
    inventoryActiveCategory = category;
    document.querySelectorAll("[data-inventory-category]").forEach(node => node.classList.toggle("active", node.dataset.inventoryCategory === category));
    renderInventoryGrid();
    renderInventorySlotRail();
  };
  document.getElementById("inventoryCategoryTabs")?.addEventListener("click",event=>{
    const button=event.target.closest("[data-inventory-category]");if(!button)return;
    setCategory(button.dataset.inventoryCategory);
  });
  document.getElementById("inventorySlotRail")?.addEventListener("click",event=>{
    const button=event.target.closest("[data-inventory-rail-category]");if(!button)return;
    setCategory(button.dataset.inventoryRailCategory);
  });
  document.getElementById("inventorySaveButton")?.addEventListener("click",saveInventorySelection);
  document.getElementById("inventoryClearAllButton")?.addEventListener("click",clearAllInventoryEquipment);
  document.getElementById("inventorySearch")?.addEventListener("input",renderInventoryGrid);
  document.getElementById("inventoryOwnershipFilter")?.addEventListener("change",renderInventoryGrid);
  grid.addEventListener("click",event=>{const card=event.target.closest("[data-inventory-item]");if(!card)return;inventorySelectedItem=card.dataset.inventoryItem;renderInventory();});
  document.getElementById("inventoryItemAction")?.addEventListener("click",event=>toggleInventoryItem(event.currentTarget.dataset.itemId));
  document.getElementById("inventoryRemoveAction")?.addEventListener("click",event=>toggleInventoryItem(event.currentTarget.dataset.itemId));
  document.getElementById("inventoryCharacterSwitcher")?.addEventListener("click",async event=>{
    const buyButton = event.target.closest("[data-inventory-animal-buy]");
    if (buyButton) {
      await beginAnimalPurchase(buyButton.dataset.inventoryAnimalBuy);
      return;
    }
    const button=event.target.closest("[data-inventory-character]");if(!button||button.disabled)return;
    await setActiveAssistantAnimal(button.dataset.inventoryCharacter);
    await loadInventoryState();
  });
  renderInventory();
}


async function handleAnimalPaymentReturn() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("animal_payment") !== "return") return;

  const orderId = params.get("order_id") || "";
  const validOrderId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId);
  const chat = document.getElementById("penguinChat");
  if (chat) chat.classList.remove("hidden");
  setAssistantStatus("paymentPending");

  if (!validOrderId) {
    setAssistantStatus("paymentFailed");
    cleanAnimalPaymentUrl();
    return;
  }
  if (!currentUser) {
    setAssistantStatus("signInRequired");
    // Keep the order id; after signing in, the auth listener retries verification.
    return;
  }

  // Payme sends a server-to-server callback. Poll only the signed-in user's
  // RLS-protected order row; the browser never unlocks an animal itself.
  const maxChecks = 18;
  for (let attempt = 0; attempt < maxChecks; attempt++) {
    const { data, error } = await supabaseClient
      .from("animal_purchase_orders")
      .select("status, animal_id")
      .eq("id", orderId)
      .maybeSingle();

    if (error) {
      console.error("Could not verify animal payment status:", error);
      setAssistantStatus("paymentStillPending");
      // Keep the order_id in the URL so refreshing the page can check again.
      return;
    }

    if (!data) {
      setAssistantStatus("paymentFailed");
      cleanAnimalPaymentUrl();
      return;
    }

    if (data.status === "paid") {
      await loadAssistantState();
      await loadInventoryState();
      setAssistantStatus("paymentSuccess");
      showAssistantTabFromPayment();
      cleanAnimalPaymentUrl();
      return;
    }

    if (["failed", "cancelled", "expired"].includes(data.status)) {
      setAssistantStatus("paymentFailed");
      cleanAnimalPaymentUrl();
      return;
    }

    await new Promise(resolve => setTimeout(resolve, 1500));
  }

  setAssistantStatus("paymentStillPending");
  // Keep the order_id in the URL so the user can refresh and retry verification.
}

function cleanAnimalPaymentUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete("animal_payment");
  url.searchParams.delete("order_id");
  window.history.replaceState({}, document.title, `${url.pathname}${url.search}${url.hash}`);
}

function showAssistantTabFromPayment() {
  document.querySelectorAll("[data-assistant-view]").forEach(view => {
    const active = view.dataset.assistantView === "help";
    view.classList.toggle("hidden", !active);
    view.hidden = !active;
  });
}

function applyAssistantHiddenState() {
  const widget = document.getElementById("penguinAssistant");
  const tab = document.getElementById("assistantRestoreTab");
  if (widget) widget.classList.toggle("assistant-is-hidden", assistantHidden);
  if (tab) tab.hidden = !assistantHidden;
}
async function setAssistantHidden(hidden) {
  assistantHidden = Boolean(hidden);
  if (assistantHidden && assistantHandsFreeEnabled) stopAssistantHandsFree();
  applyAssistantHiddenState();
  const chat = document.getElementById("penguinChat");
  chat?.classList.add("hidden");
  if (!currentUser || !assistantSchemaReady) return;
  const { error } = await supabaseClient.from("user_assistant_settings")
    .update({ assistant_hidden: assistantHidden, updated_at: new Date().toISOString() })
    .eq("user_id", currentUser.id);
  if (error) {
    console.warn("Could not save assistant visibility:", error);
    try { localStorage.setItem(`sevened-assistant-hidden-${currentUser.id}`, String(assistantHidden)); } catch {}
  } else {
    try { localStorage.removeItem(`sevened-assistant-hidden-${currentUser.id}`); } catch {}
  }
}
function updateAssistantHandsFreeButton() {
  const button = document.getElementById("assistantHandsfreeButton");
  if (button) {
    button.textContent = assistantUiText(assistantHandsFreeEnabled ? "handsfreeStop" : "handsfreeStart");
    button.setAttribute("aria-pressed", String(assistantHandsFreeEnabled));
    button.setAttribute("aria-label", assistantUiText(assistantHandsFreeEnabled ? "handsfreeStop" : "handsfreeStart"));
    button.title = assistantHandsFreeEnabled ? "SEVI chaqiruvini o‘chirish" : "SEVI chaqiruvini faollashtirish";
  }
  const launcher = document.getElementById("penguinLauncher");
  if (launcher) {
    launcher.classList.toggle("assistant-listening", assistantHandsFreeEnabled);
    launcher.setAttribute("aria-label", assistantHandsFreeEnabled ? "SEVI faol — chaqiruvni tinglayapti" : "SEVI yordamchini ochish");
    launcher.title = assistantHandsFreeEnabled ? "SEVI faol — “Hey SEVI” deb chaqiring" : "SEVI yordamchini ochish";
  }
}
function stopAssistantHandsFree(message = assistantUiText("handsfreeOff")) {
  assistantHandsFreeEnabled = false;
  assistantWakeConversationUntil = 0;
  if (assistantHandsFreeRestartTimer) clearTimeout(assistantHandsFreeRestartTimer);
  assistantHandsFreeRestartTimer = null;
  const recognition = assistantHandsFreeRecognition;
  assistantHandsFreeRecognition = null;
  if (recognition) {
    recognition.onend = null;
    try { recognition.stop(); } catch { try { recognition.abort(); } catch {} }
  }
  updateAssistantHandsFreeButton();
  assistantVoiceFeedback(message);
}
function openAssistantChatForWakeWord() {
  if (assistantHidden) return;
  const widget = document.getElementById("penguinAssistant");
  const chat = document.getElementById("penguinChat");
  if (!widget || !chat) return;
  if (chat.classList.contains("hidden")) {
    chat.classList.remove("hidden");
    const rect = widget.getBoundingClientRect();
    chat.classList.toggle("below", rect.top < 360);
    document.querySelectorAll("[data-assistant-view]").forEach(view => {
      const active = view.dataset.assistantView === "help";
      view.classList.toggle("hidden", !active);
      view.hidden = !active;
    });
    refreshAssistantCopy();
  }
}
function extractAssistantWakeCommand(transcript) {
  const raw = String(transcript || "").trim();
  // Accept the chosen name on its own or with a short greeting in the user's selected language.
  const match = raw.match(/^\s*(?:(?:hey|hei|hay|эй|эйй)[,\s]+)?(?:sevi|sevy|севи|сэви)(?=$|[\s,!.?;:—-])[\s,!.?;:—-]*/iu);
  if (!match) return null;
  return raw.slice(match[0].length).trim().replace(/^(?:iltimos|please|пожалуйста|lütfen)\s+/i, "");
}
function pauseAssistantWakeRecognition() {
  const recognition = assistantHandsFreeRecognition;
  assistantHandsFreeRecognition = null;
  if (recognition) {
    recognition.onend = null;
    try { recognition.stop(); } catch { try { recognition.abort(); } catch {} }
  }
}
function handleAssistantWakeTranscript(transcript) {
  const raw = String(transcript || "").trim();
  if (!raw || !assistantHandsFreeEnabled) return;
  const commandAfterWake = extractAssistantWakeCommand(raw);
  if (commandAfterWake !== null) {
    openAssistantChatForWakeWord();
    assistantWakeConversationUntil = Date.now() + 30000;
    if (commandAfterWake) {
      pauseAssistantWakeRecognition();
      handleAssistantVoiceCommand(commandAfterWake, { fromVoice: true, wakeWord: true });
    } else {
      assistantWakeConversationUntil = Date.now() + 30000;
      speakAssistant(assistantUiText("wakeAcknowledged"));
    }
    return;
  }
  // Once SEVI is called, allow natural follow-up turns for a short conversational window.
  if (Date.now() < assistantWakeConversationUntil) {
    assistantWakeConversationUntil = Date.now() + 30000;
    openAssistantChatForWakeWord();
    pauseAssistantWakeRecognition();
    handleAssistantVoiceCommand(raw, { fromVoice: true, wakeWord: true });
  }
}
function launchAssistantHandsFreeRecognition() {
  if (!assistantHandsFreeEnabled || assistantHandsFreeRecognition) return;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    stopAssistantHandsFree(assistantUiText("wakeUnsupported"));
    return;
  }
  try {
    const recognition = new Recognition();
    assistantHandsFreeRecognition = recognition;
    recognition.lang = ({ uz: "uz-UZ", en: "en-US", ru: "ru-RU", tr: "tr-TR" })[activeLanguage] || "uz-UZ";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => assistantVoiceFeedback(assistantUiText("handsfreeListening"));
    recognition.onresult = event => {
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index];
        if (!result?.isFinal) continue;
        const transcript = String(result[0]?.transcript || "").trim();
        if (transcript) {
          handleAssistantWakeTranscript(transcript);
          break;
        }
      }
    };
    recognition.onerror = event => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        localStorage.setItem("sevened-assistant-handsfree", "false");
        stopAssistantHandsFree(assistantUiText("micDenied"));
      } else if (event.error !== "aborted") {
        assistantVoiceFeedback(assistantUiText("wakeUnsupported"));
      }
    };
    recognition.onend = () => {
      if (assistantHandsFreeRecognition === recognition) assistantHandsFreeRecognition = null;
      // Browsers can end continuous recognition after silence; keep the opted-in wake word active.
      if (assistantHandsFreeEnabled && !document.hidden) {
        assistantHandsFreeRestartTimer = setTimeout(launchAssistantHandsFreeRecognition, 700);
      }
    };
    recognition.start();
  } catch (error) {
    console.warn("SEVI wake-word recognition could not start:", error);
    assistantHandsFreeRecognition = null;
    assistantHandsFreeEnabled = false;
    updateAssistantHandsFreeButton();
    assistantVoiceFeedback(assistantUiText("wakeUnsupported"));
  }
}
function startAssistantHandsFree(options = {}) {
  const persist = options.persist !== false;
  if (assistantHandsFreeEnabled) {
    if (persist) localStorage.setItem("sevened-assistant-handsfree", "false");
    stopAssistantHandsFree();
    return;
  }
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    assistantVoiceFeedback(assistantUiText("wakeUnsupported"));
    return;
  }
  assistantHandsFreeEnabled = true;
  assistantWakeConversationUntil = 0;
  if (persist) localStorage.setItem("sevened-assistant-handsfree", "true");
  updateAssistantHandsFreeButton();
  launchAssistantHandsFreeRecognition();
}
function resumeAssistantHandsFreeOnOpen() {
  const optedIn = localStorage.getItem("sevened-assistant-handsfree") === "true";
  if (optedIn && !assistantHandsFreeEnabled) startAssistantHandsFree({ persist: false });
}
function speakAssistant(text) {
  const message = String(text || "").trim();
  if (!message) return;
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    const status = document.getElementById("assistantVoiceStatus");
    if (status) status.textContent = assistantUiText("speechUnsupported");
    if (assistantHandsFreeEnabled) assistantHandsFreeRestartTimer = setTimeout(launchAssistantHandsFreeRecognition, 450);
    return;
  }
  // Pause recognition while the assistant speaks to prevent it from hearing its own voice.
  const shouldResumeHandsFree = assistantHandsFreeEnabled;
  if (assistantHandsFreeRecognition) {
    const recognition = assistantHandsFreeRecognition;
    assistantHandsFreeRecognition = null;
    recognition.onend = null;
    try { recognition.stop(); } catch { try { recognition.abort(); } catch {} }
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(message);
  const locale = { uz: "uz-UZ", en: "en-US", ru: "ru-RU", tr: "tr-TR" }[activeLanguage] || "uz-UZ";
  utterance.lang = locale;
  utterance.volume = Number(document.getElementById("assistantVoiceVolume")?.value || 0.85);
  utterance.rate = Number(document.getElementById("assistantVoiceRate")?.value || 1);
  const voices = window.speechSynthesis.getVoices?.() || [];
  const voice = voices.find(item => item.lang?.toLowerCase() === locale.toLowerCase()) || voices.find(item => item.lang?.toLowerCase().startsWith(locale.slice(0,2)));
  if (voice) utterance.voice = voice;
  utterance.onend = () => {
    if (shouldResumeHandsFree && assistantHandsFreeEnabled) {
      assistantWakeConversationUntil = Date.now() + 30000;
      assistantHandsFreeRestartTimer = setTimeout(launchAssistantHandsFreeRecognition, 550);
    }
  };
  utterance.onerror = () => {
    if (shouldResumeHandsFree && assistantHandsFreeEnabled) {
      assistantWakeConversationUntil = Date.now() + 30000;
      assistantHandsFreeRestartTimer = setTimeout(launchAssistantHandsFreeRecognition, 550);
    }
  };
  assistantLastSpokenText = message;
  window.speechSynthesis.speak(utterance);
}
function assistantVoiceFeedback(text) {
  const el = document.getElementById("assistantVoiceStatus");
  if (el) el.textContent = text;
}
function appendAssistantChatMessage(role, content) {
  const area = document.getElementById("assistantChatMessages");
  if (!area) return;
  const bubble = document.createElement("div");
  bubble.className = `assistant-chat-message ${role === "user" ? "is-user" : "is-assistant"}`;
  bubble.dataset.role = role;
  bubble.textContent = String(content || "");
  area.appendChild(bubble);
  while (area.children.length > 36) area.removeChild(area.firstElementChild);
  area.scrollTop = area.scrollHeight;
}

function assistantChatLanguageName() {
  return ({ uz: "Uzbek (Latin)", en: "English", ru: "Russian", tr: "Turkish" })[activeLanguage] || "Uzbek (Latin)";
}

function trimAssistantChatHistory() {
  assistantChatHistory = assistantChatHistory.slice(-16);
  while (assistantChatHistory.length && assistantChatHistory[0].role !== "user") assistantChatHistory.shift();
}

async function sendAssistantChatMessage(rawText, options = {}) {
  const message = String(rawText || "").trim();
  if (!message) return;
  if (assistantChatSending) return;
  if (!currentUser) {
    assistantVoiceFeedback("AI suhbatdan foydalanish uchun avval akkauntingizga kiring.");
    return;
  }
  const input = document.getElementById("assistantVoiceInput");
  const send = document.getElementById("assistantVoiceSend");
  assistantChatSending = true;
  if (send) send.disabled = true;
  if (input) input.disabled = true;
  appendAssistantChatMessage("user", message);
  assistantChatHistory.push({ role: "user", content: message });
  trimAssistantChatHistory();
  assistantVoiceFeedback("SEVENED javob tayyorlamoqda…");
  try {
    const { data, error } = await supabaseClient.functions.invoke("sevened-assistant-chat", {
      body: { messages: assistantChatHistory, language: assistantChatLanguageName() }
    });
    if (error) throw error;
    const reply = String(data?.reply || "").trim();
    if (!reply) throw new Error("AI_EMPTY_RESPONSE");
    assistantChatHistory.push({ role: "assistant", content: reply });
    trimAssistantChatHistory();
    appendAssistantChatMessage("assistant", reply);
    assistantVoiceFeedback(data?.remaining_messages !== undefined
      ? `Javob tayyor. Bugun yana ${data.remaining_messages} ta AI xabari yuborishingiz mumkin.`
      : "Javob tayyor.");
    if (assistantVoiceRepliesEnabled || options.fromVoice) speakAssistant(reply);
  } catch (error) {
    if (assistantChatHistory.at(-1)?.role === "user") assistantChatHistory.pop();
    console.error("SEVENED AI assistant error:", error);
    let messageText = "AI yordamchi hozir javob bera olmadi. Internet, Supabase Edge Function va OPENAI_API_KEY sozlamalarini tekshiring.";
    const context = `${error?.message || ""} ${error?.context?.status || ""}`.toLowerCase();
    if (context.includes("429") || context.includes("quota")) messageText = "Bugungi AI xabarlar limiti tugadi. Ertaga yana davom ettirishingiz mumkin.";
    else if (context.includes("401") || context.includes("unauthorized")) messageText = "Sessiya muddati tugagan ko‘rinadi. Akkauntingizdan qayta kiring.";
    appendAssistantChatMessage("assistant", messageText);
    assistantVoiceFeedback(messageText);
    if (assistantVoiceRepliesEnabled || options.fromVoice) speakAssistant(messageText);
  } finally {
    assistantChatSending = false;
    if (send) send.disabled = false;
    if (input) input.disabled = false;
    if (input) input.focus();
  }
}

async function handleAssistantVoiceCommand(rawText, options = {}) {
  const raw = String(rawText || "").trim();
  if (!raw) { assistantVoiceFeedback(assistantUiText("emptyVoice")); return; }
  const normalized = raw.toLocaleLowerCase().replace(/[’‘`]/g, "'");
  const commands = [
    { target: "dashboard", patterns: /bosh sahifa|asosiy sahifa|\bhome\b|\bdashboard\b|главн|ana sayfa/ , reply: "openedDashboard" },
    { target: "tasks", patterns: /vazifa|vazifalar|topshiriq|assignment|homework|задан|görev|ödev/ , reply: "openedTasks" },
    { target: "guides", patterns: /qo.?llanma|qo.?llanmalar|guide|material|материал|rehber|kılavuz/ , reply: "openedGuides" },
    { target: "results", patterns: /natija|natijalar|result|score|результат|sonuç/ , reply: "openedResults" },
    { target: "calendar", patterns: /taqvim|kalendar|calendar|календар|takvim/ , reply: "openedCalendar" },
    { target: "news", patterns: /yangilik|yangiliklar|news|новост|haber/ , reply: "openedNews" },
    { target: "store", patterns: /do.?kon|dukkan|store|shop|магазин|mağaza/ , reply: "openedStore" },
    { target: "purchases", patterns: /xarid|xaridlar|sotib olish|purchase|orders|покупк|satın al/ , reply: "openedPurchases" },
    { target: "settings", patterns: /sozlama|sozlamalar|settings|profil|profile|настрой|ayar/ , reply: "openedSettings" },
    { target: "help", patterns: /yordam|help|помощ|yardım/ , reply: "openedHelp" }
  ];
  const matched = commands.find(item => item.patterns.test(normalized));
  if (!matched) {
    await sendAssistantChatMessage(raw, options);
    return;
  }
  appendAssistantChatMessage("user", raw);
  const sectionExists = document.querySelector(`main > .section#${matched.target}`);
  if (!sectionExists) {
    const fallback = assistantUiText("unknownVoice");
    appendAssistantChatMessage("assistant", fallback);
    assistantVoiceFeedback(fallback);
    if (assistantVoiceRepliesEnabled || options.fromVoice) speakAssistant(fallback);
    return;
  }
  showPage(matched.target);
  const response = assistantUiText(matched.reply);
  appendAssistantChatMessage("assistant", response);
  assistantVoiceFeedback(response);
  if (assistantVoiceRepliesEnabled || options.fromVoice) speakAssistant(response);
}

function initializeAssistantVoice() {
  const toggle = document.getElementById("assistantVoiceReplyToggle");
  const volume = document.getElementById("assistantVoiceVolume");
  const rate = document.getElementById("assistantVoiceRate");
  const handsfree = document.getElementById("assistantHandsfreeButton");
  const input = document.getElementById("assistantVoiceInput");
  const send = document.getElementById("assistantVoiceSend");
  const speak = document.getElementById("assistantSpeakButton");
  const stop = document.getElementById("assistantStopVoice");
  if (!toggle || !input) return;
  assistantVoiceRepliesEnabled = localStorage.getItem("sevened-assistant-voice-replies") === "true";
  toggle.checked = assistantVoiceRepliesEnabled;
  if (volume) volume.value = localStorage.getItem("sevened-assistant-volume") || "0.85";
  if (rate) rate.value = localStorage.getItem("sevened-assistant-rate") || "1";
  updateAssistantHandsFreeButton();
  toggle.addEventListener("change", () => {
    assistantVoiceRepliesEnabled = toggle.checked;
    localStorage.setItem("sevened-assistant-voice-replies", String(toggle.checked));
  });
  volume?.addEventListener("input", () => localStorage.setItem("sevened-assistant-volume", volume.value));
  rate?.addEventListener("input", () => localStorage.setItem("sevened-assistant-rate", rate.value));
  handsfree?.addEventListener("click", () => startAssistantHandsFree({ persist: true }));
  send?.addEventListener("click", async () => {
    const text = input.value.trim();
    if (!text) { assistantVoiceFeedback(assistantUiText("emptyVoice")); return; }
    input.value = "";
    await handleAssistantVoiceCommand(text, { fromVoice: false });
  });
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey && !(event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      send?.click();
    }
  });
  speak?.addEventListener("click", () => speakAssistant(assistantLastSpokenText || document.getElementById("penguinChatIntro")?.textContent || ""));
  stop?.addEventListener("click", () => {
    window.speechSynthesis?.cancel();
    assistantVoiceRecognition?.abort?.();
    assistantVoiceRecognition = null;
    stopAssistantHandsFree(assistantUiText("stopped"));
    localStorage.setItem("sevened-assistant-handsfree", "false");
    assistantVoiceFeedback(assistantUiText("stopped"));
  });
  // After the user has explicitly enabled SEVI once, attempt to restore the wake word on later visits.
  // Some browsers require a fresh gesture after reload; the visible activation control remains available.
  if (localStorage.getItem("sevened-assistant-handsfree") === "true") {
    setTimeout(() => {
      if (!document.hidden && !assistantHidden && !assistantHandsFreeEnabled) {
        startAssistantHandsFree({ persist: false });
      }
    }, 900);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pauseAssistantWakeRecognition();
      window.speechSynthesis?.cancel();
    } else if (assistantHandsFreeEnabled && !assistantHandsFreeRecognition) {
      launchAssistantHandsFreeRecognition();
    }
  });
  window.addEventListener("pagehide", () => {
    assistantHandsFreeEnabled = false;
    if (assistantHandsFreeRestartTimer) clearTimeout(assistantHandsFreeRestartTimer);
    assistantHandsFreeRestartTimer = null;
    assistantHandsFreeRecognition?.abort?.();
    assistantHandsFreeRecognition = null;
    window.speechSynthesis?.cancel();
  });
}
function refreshAssistantCopy() {
  const t = translations[activeLanguage] || translations.uz;
  const put = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
  put("penguinChatTitle", t.assistantTitle);
  put("penguinChatSubtitle", t.assistantSubtitle);
  put("penguinChatIntro", t.helpIntro);
  put("penguinChatNote", t.helpNote);
  put("assistantManageButton", assistantUiText("manage"));
  put("assistantHideButton", assistantUiText("hide"));
  updateAssistantHandsFreeButton();
  put("assistantVoiceSend", assistantUiText("send"));
  put("assistantSpeakButton", assistantUiText("speak"));
  put("assistantCharactersBack", assistantUiText("back"));
  put("assistantVoiceVolumeText", assistantUiText("volume"));
  put("assistantVoiceRateText", assistantUiText("speed"));
  const voiceInput = document.getElementById("assistantVoiceInput");
  if (voiceInput) { voiceInput.placeholder = assistantUiText("voicePlaceholder"); voiceInput.setAttribute("aria-label", assistantUiText("voicePlaceholder")); }
  const voiceToggleLabel = document.querySelector(".assistant-voice-toggle");
  if (voiceToggleLabel) voiceToggleLabel.lastChild.textContent = " " + assistantUiText("voiceOn");
  const voiceNote = document.getElementById("assistantVoiceStatus");
  if (voiceNote && !assistantVoiceRecognition && !assistantHandsFreeRecognition) voiceNote.textContent = assistantUiText("voiceNote");
  renderAssistantOnboarding();
  renderAssistantCharacterManager();
  const keys = { tasks: "tasksHelp", guides: "guidesHelp", results: "resultsHelp", help: "helpHelp" };
  document.querySelectorAll(".penguin-chat-actions button").forEach(button => {
    const key = keys[button.dataset.helpKey];
    if (key) button.textContent = t[key];
  });
  const widget = document.getElementById("penguinAssistant");
  const handle = document.getElementById("penguinMoveHandle");
  if (widget) widget.setAttribute("aria-label", t.assistantTitle);
  const launcher = document.getElementById("penguinLauncher");
  if (launcher) {
    launcher.setAttribute("aria-label", assistantHandsFreeEnabled ? "SEVI faol — chaqiruvni tinglayapti" : t.assistantTitle);
    launcher.title = assistantHandsFreeEnabled ? "SEVI faol — “Hey SEVI” deb chaqiring" : t.assistantTitle;
  }
  if (handle) handle.title = t.moveAssistant || (activeLanguage === "en" ? "Move assistant" : activeLanguage === "ru" ? "Переместить помощника" : activeLanguage === "tr" ? "Yardımcıyı taşı" : "Yordamchini ko‘chirish");
  renderAnimalStore();
}

(() => {
  const widget = document.getElementById("penguinAssistant");
  const launcher = document.getElementById("penguinLauncher");
  const chat = document.getElementById("penguinChat");
  const close = document.getElementById("penguinChatClose");
  const handle = document.getElementById("penguinMoveHandle");
  const manage = document.getElementById("assistantManageButton");
  const hide = document.getElementById("assistantHideButton");
  const restore = document.getElementById("assistantRestoreTab");
  if (!widget || !launcher || !chat || !handle) return;

  function showAssistantView(viewName) {
    document.querySelectorAll("[data-assistant-view]").forEach(view => {
      const active = view.dataset.assistantView === viewName;
      view.classList.toggle("hidden", !active);
      view.hidden = !active;
    });
  }
  function showAssistantHelp() { showAssistantView("help"); }

  launcher.addEventListener("click", () => {
    const opening = chat.classList.contains("hidden");
    chat.classList.toggle("hidden");
    if (opening) {
      const rect = widget.getBoundingClientRect();
      chat.classList.toggle("below", rect.top < 360);
      showAssistantHelp();
      refreshAssistantCopy();
      resumeAssistantHandsFreeOnOpen();
    }
  });
  close?.addEventListener("click", () => {
    chat.classList.add("hidden");
  });
  manage?.addEventListener("click", () => {
    renderAssistantCharacterManager();
    showAssistantView("characters");
  });
  document.getElementById("assistantCharactersBack")?.addEventListener("click", showAssistantHelp);
  hide?.addEventListener("click", () => setAssistantHidden(true));
  restore?.addEventListener("click", () => {
    const stored = (() => { try { return JSON.parse(localStorage.getItem("sevened-penguin-position") || "null"); } catch { return null; } })();
    const assistantWidth = window.matchMedia("(max-width:700px)").matches ? 82 : 106;
    const assistantHeight = window.matchMedia("(max-width:700px)").matches ? 96 : 122;
    if (!stored || !Number.isFinite(stored.x) || stored.x > window.innerWidth - assistantWidth - 10) {
      widget.style.left = `${Math.max(8, window.innerWidth - assistantWidth - 18)}px`;
      widget.style.top = `${Math.max(8, Math.min(stored?.y || window.innerHeight - assistantHeight - 18, window.innerHeight - assistantHeight - 8))}px`;
    }
    setAssistantHidden(false);
    resumeAssistantHandsFreeOnOpen();
  });
  document.getElementById("assistantCharactersGrid")?.addEventListener("click", async event => {
    const button = event.target.closest("[data-assistant-character]");
    if (!button) return;
    const animalId = button.dataset.assistantCharacter;
    if (button.dataset.owned === "true") await setActiveAssistantAnimal(animalId);
    else await beginAnimalPurchase(animalId);
    renderAssistantCharacterManager();
  });
  document.addEventListener("click", event => {
    if (!widget.contains(event.target) && !chat.classList.contains("hidden")) {
      chat.classList.add("hidden");
    }
  });
  document.querySelectorAll(".penguin-chat-actions button").forEach(btn => {
    btn.addEventListener("click", () => {
      const targetSelector = btn.dataset.helpTarget || "";
      const target = document.querySelector(targetSelector);
      if (!target) return;
      chat.classList.add("hidden");
      // Switch the page first, so a shortcut never tries to scroll to a hidden section.
      showPage(target.id);
      if (assistantVoiceRepliesEnabled) speakAssistant(`${btn.textContent.trim()} bo‘limini ochdim.`);
    });
  });

  const saved = (() => { try { return JSON.parse(localStorage.getItem("sevened-penguin-position") || "null"); } catch { return null; } })();
  const applyPosition = (x, y) => {
    const maxX = Math.max(8, window.innerWidth - widget.offsetWidth - 8);
    const maxY = Math.max(8, window.innerHeight - widget.offsetHeight - 8);
    const left = Math.min(Math.max(8, x), maxX);
    const top = Math.min(Math.max(8, y), maxY);
    widget.style.left = `${left}px`; widget.style.top = `${top}px`;
    widget.style.right = "auto"; widget.style.bottom = "auto";
    try { localStorage.setItem("sevened-penguin-position", JSON.stringify({ x: left, y: top })); } catch {}
  };
  if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) applyPosition(saved.x, saved.y);
  let dragging = false;
  handle.addEventListener("pointerdown", event => {
    event.preventDefault(); event.stopPropagation();
    dragging = true; widget.classList.add("dragging");
    handle.setPointerCapture?.(event.pointerId);
    const rect = widget.getBoundingClientRect();
    const offsetX = event.clientX - rect.left; const offsetY = event.clientY - rect.top;
    const move = e => { if (dragging) applyPosition(e.clientX - offsetX, e.clientY - offsetY); };
    const up = () => {
      dragging = false; widget.classList.remove("dragging");
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up);
      const movedRect = widget.getBoundingClientRect();
      if (movedRect.right >= window.innerWidth - 10) setAssistantHidden(true);
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  });
  window.addEventListener("resize", () => {
    const rect = widget.getBoundingClientRect();
    if (widget.style.left) applyPosition(rect.left, rect.top);
  });
  refreshAssistantCopy();
})();

// Initialize optional voice controls. Voice replies are disabled by default.
initializeAssistantVoice();

// Apply the saved language after assistant UI functions are initialized.
if (languageSelect) {
  const savedLanguage = localStorage.getItem("sevened-language") || "uz";
  applyLanguage(savedLanguage);
  languageSelect.addEventListener("change", () => applyLanguage(languageSelect.value));
}

// Task expiry check runs while the signed-in app is open.
setInterval(() => {
  if (!currentUser || !tasks.length) return;
  const before = tasks.length;
  archiveExpiredTasks();
  if (tasks.length !== before) renderTasks();
}, 60 * 1000);

(function initExtraSettings() {
  const language = $("#settingsLanguageSelect");
  const topLanguage = $("#languageSelect");
  if (language && topLanguage) {
    language.value = topLanguage.value || "uz";
    language.addEventListener("change", () => { topLanguage.value = language.value; topLanguage.dispatchEvent(new Event("change", {bubbles:true})); });
    topLanguage.addEventListener("change", () => { language.value = topLanguage.value; });
  }
  const notifications = $("#notificationsToggle");
  if (notifications) {
    notifications.checked = localStorage.getItem("sevened-notifications-enabled") === "true";
    notifications.addEventListener("change", async () => {
      if (notifications.checked && "Notification" in window && Notification.permission === "default") await Notification.requestPermission();
      localStorage.setItem("sevened-notifications-enabled", String(notifications.checked));
    });
  }
})();

// Start only after the language, assistant and inventory modules are defined.
initializeApp();
