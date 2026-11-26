export function mapAuthError(
  rawError: string | null | undefined,
  language: "tr" | "en"
): string {
  const tr = language === "tr";
  const code = (rawError || "").trim();

  if (
    code === "MISSING_CREDENTIALS" ||
    code === "Email/phone and password are required"
  ) {
    return tr
      ? "E-posta/telefon ve şifre alanlarını doldurmalısın."
      : "Please enter both your email/phone and password.";
  }

  if (code === "USER_NOT_FOUND" || code === "User not found") {
    return tr
      ? "Bu e-posta veya telefonla eşleşen bir hesap bulunamadı."
      : "No account found with that email or phone number.";
  }

  if (
    code === "OAUTH_ONLY" ||
    code.includes("Google/OAuth") ||
    code.includes("OAuth login")
  ) {
    return tr
      ? "Bu hesap Google ile açılmış. Yukarıdaki \"Google ile devam et\" butonunu kullan."
      : "This account uses Google sign-in. Use the \"Continue with Google\" button above.";
  }

  if (
    code === "EMAIL_NOT_VERIFIED" ||
    code === "Please verify your email first"
  ) {
    return tr
      ? "Hesabın henüz doğrulanmamış görünüyor."
      : "Please verify your email before signing in.";
  }

  if (
    code === "INVALID_PASSWORD" ||
    code === "Invalid password" ||
    code === "CredentialsSignin"
  ) {
    return tr
      ? "Şifre hatalı görünüyor. Geçen yılki şifreni hatırlamıyorsan organizatörle iletişime geçebilirsin."
      : "Incorrect password. Check for typos or contact the host if you forgot last year's password.";
  }

  if (code === "OAuthAccountNotLinked") {
    return tr
      ? "Bu e-posta zaten kayıtlı. Önce şifrenle giriş yapıp Profil üzerinden Google hesabını bağlayabilirsin."
      : "This email is already registered. Sign in with your password first, then link Google in Profile.";
  }

  if (code === "AccessDenied") {
    return tr
      ? "Giriş izni iptal edildi veya reddedildi."
      : "Sign-in permission was cancelled or denied.";
  }

  if (code === "User with this email already exists") {
    return tr
      ? "Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene."
      : "An account with this email already exists. Try signing in.";
  }

  if (code === "User with this phone number already exists") {
    return tr
      ? "Bu telefon numarası zaten kayıtlı. Giriş yapmayı dene."
      : "An account with this phone number already exists. Try signing in.";
  }

  if (code === "Invalid verification code") {
    return tr
      ? "Doğrulama kodu hatalı. Geçici kodu (520260) kontrol et."
      : "Invalid verification code.";
  }

  if (
    code === "Name, email, and password are required" ||
    code === "Name, email and password required"
  ) {
    return tr
      ? "Ad, e-posta ve şifre alanları zorunlu."
      : "Name, email, and password are required.";
  }

  if (code.includes("Password must be at least")) {
    return tr
      ? "Şifre en az 6 karakter olmalı."
      : "Password must be at least 6 characters.";
  }

  return tr
    ? "Giriş yapılamadı. Bilgilerini kontrol edip tekrar dene."
    : "Couldn't sign in. Check your details and try again.";
}
