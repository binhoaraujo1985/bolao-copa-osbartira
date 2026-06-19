// =====================================================
// CONFIGURAÇÃO DO FIREBASE - PREENCHA COM SEUS DADOS
// =====================================================
// 1. Acesse https://console.firebase.google.com
// 2. Crie um projeto chamado "bolao-copa-2026"
// 3. Ative Authentication (Email/Senha) e Firestore Database
// 4. Em "Configurações do projeto > Seus apps", adicione um app Web
// 5. Cole as configurações abaixo substituindo os valores de exemplo
// =====================================================

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCaGd_wTcqxTBeyKhze80pzTOn7QMVq0LI",
  authDomain: "bolao-copa-osbartira.firebaseapp.com",
  projectId: "bolao-copa-osbartira",
  storageBucket: "bolao-copa-osbartira.firebasestorage.app",
  messagingSenderId: "700984593554",
  appId: "1:700984593554:web:5aeba466de5efa2b1fea4b"
};

// Código secreto para criar conta de administrador
// Mude para uma senha que só você saiba!
const ADMIN_CODE = "copa2026admin";

// Inicializa Firebase
firebase.initializeApp(FIREBASE_CONFIG);
