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

  if (code === "ARCHIVED_2025_ACCOUNT") {
    return tr
      ? "Bu yıl herkes yeni hesap açıyor! Geçen yılki hesabın 2025 arşivinde saklanıyor — lütfen 'Hesap oluştur' ile yeni hesabını aç."
      : "Everyone creates a fresh account this year! Your 2025 account stays in the archive — please use 'Create account' to join kiki ’27.";
  }

  if (code === "ACCOUNT_DEACTIVATED") {
    return tr
      ? "Bu hesap yönetici tarafından devre dışı bırakılmış."
      : "This account has been deactivated by an admin.";
  }

  if (code === "Verification email could not be sent") {
    return tr
      ? "Doğrulama e-postası gönderilemedi. Lütfen e-posta adresini kontrol edip tekrar dene."
      : "Verification email could not be sent. Please check your email and try again.";
  }

  if (
    code === "INVALID_PASSWORD" ||
    code === "Invalid password" ||
    code === "CredentialsSignin"
  ) {
    return tr
      ? "Şifre hatalı görünüyor. Yazım hatası olup olmadığını kontrol et."
      : "Incorrect password. Please double-check your password and try again.";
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

  if (
    code === "Invalid verification code" ||
    code === "Invalid or expired verification code"
  ) {
    return tr
      ? "Doğrulama kodu hatalı veya süresi dolmuş. E-postandaki 6 haneli kodu kontrol et ya da yeni kod iste."
      : "Invalid or expired verification code.";
  }

  if (
    code === "Name, email, and password are required" ||
    code === "Name, email and password required" ||
    code === "Name, email, password, and verification code are required" ||
    code === "Email is required"
  ) {
    return tr
      ? "Ad, e-posta, şifre ve doğrulama kodu alanları zorunlu."
      : "Please fill in all required fields.";
  }

  if (
    code === "Failed to process request" ||
    code === "Failed to register user"
  ) {
    return tr
      ? "İşlem sırasında sunucu hatası oluştu. Lütfen tekrar dene."
      : "Server error while processing your request. Please try again.";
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
