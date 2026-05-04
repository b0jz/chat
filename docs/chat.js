// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, serverTimestamp, limit } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDwE2HcsZA22q7U0iFX2BAcSfBGVP0Ayjc",
  authDomain: "chat-ea2c4.firebaseapp.com",
  projectId: "chat-ea2c4",
  storageBucket: "chat-ea2c4.firebasestorage.app",
  messagingSenderId: "735864068351",
  appId: "1:735864068351:web:0b8792983240d21553d4ca",
  measurementId: "G-2LQMZK6QY1"
};

// Initialize Firebase
let app, db;
try {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
} catch (error) {
    console.error("Firebase Initialization Error:", error);
    // Note: The app will not work until valid Firebase credentials are provided.
}

// DOM Elements
const loginContainer = document.getElementById('login-container');
const chatContainer = document.getElementById('chat-container');
const usernameInput = document.getElementById('username-input');
const joinBtn = document.getElementById('join-btn');
const currentUserDisplay = document.getElementById('current-user-display');
const leaveBtn = document.getElementById('leave-btn');
const messagesArea = document.getElementById('messages-area');
const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');

// State
let currentUser = localStorage.getItem('nexus_username') || '';
let unsubscribe = null; // To hold the Firestore listener

// Initialize App State
function init() {
    if (currentUser) {
        showChat();
    } else {
        showLogin();
    }
}

// Show Chat Interface
function showChat() {
    loginContainer.classList.remove('active');
    setTimeout(() => {
        loginContainer.classList.add('hidden');
        chatContainer.classList.remove('hidden');
        chatContainer.classList.add('active');
        currentUserDisplay.textContent = currentUser;
        setupMessagesListener();
        setTimeout(() => messageInput.focus(), 500);
    }, 400); // Wait for fade out
}

// Show Login Interface
function showLogin() {
    chatContainer.classList.remove('active');
    if (unsubscribe) {
        unsubscribe(); // Stop listening to messages
    }
    setTimeout(() => {
        chatContainer.classList.add('hidden');
        loginContainer.classList.remove('hidden');
        loginContainer.classList.add('active');
        usernameInput.focus();
    }, 400);
}

// Join Chat Logic
function joinChat() {
    const username = usernameInput.value.trim();
    if (username) {
        currentUser = username;
        localStorage.setItem('nexus_username', username);
        showChat();
    } else {
        usernameInput.style.borderColor = '#ef4444'; // Red border
        setTimeout(() => usernameInput.style.borderColor = '', 1000);
    }
}

// Event Listeners for Login
joinBtn.addEventListener('click', joinChat);
usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') joinChat();
});

// Event Listener for Leaving
leaveBtn.addEventListener('click', () => {
    currentUser = '';
    localStorage.removeItem('nexus_username');
    usernameInput.value = '';
    showLogin();
});

// Setup Firestore Realtime Listener
function setupMessagesListener() {
    if (!db) {
        messagesArea.innerHTML = '<div style="text-align:center;color:#ef4444;margin-top:20px;">Firebase is not configured. Please add your credentials in chat.js.</div>';
        return;
    }

    const messagesRef = collection(db, "messages");
    const q = query(messagesRef, orderBy("createdAt", "asc"), limit(100));

    messagesArea.innerHTML = ''; // Clear current messages

    unsubscribe = onSnapshot(q, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
            if (change.type === "added") {
                const data = change.doc.data();
                renderMessage(data);
            }
        });
    }, (error) => {
        console.error("Error listening to messages: ", error);
        if(error.code === 'permission-denied') {
             messagesArea.innerHTML += `<div style="text-align:center;color:#f59e0b;margin-top:10px;">Permission denied. Please check your Firestore security rules.</div>`;
        }
    });
}

// Render a single message
function renderMessage(data) {
    const isOwn = data.user === currentUser;
    
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message');
    messageDiv.classList.add(isOwn ? 'own' : 'other');

    // Format time
    let timeString = '';
    if (data.createdAt) {
        const date = data.createdAt.toDate ? data.createdAt.toDate() : new Date();
        timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    messageDiv.innerHTML = `
        <div class="message-sender">${escapeHTML(data.user)}</div>
        <div class="message-bubble">${escapeHTML(data.text)}</div>
        <div class="message-time">${timeString}</div>
    `;

    messagesArea.appendChild(messageDiv);
    
    // Auto scroll to bottom
    messagesArea.scrollTop = messagesArea.scrollHeight;
}

// Send Message Logic
messageForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    
    if (text && db) {
        messageInput.value = ''; // Clear input immediately for better UX
        
        try {
            await addDoc(collection(db, "messages"), {
                text: text,
                user: currentUser,
                createdAt: serverTimestamp()
            });
        } catch (error) {
            console.error("Error sending message: ", error);
            // Optionally, restore the text if send failed
            // messageInput.value = text;
        }
    } else if (!db) {
         alert("Please configure Firebase first.");
    }
});

// Helper: Escape HTML to prevent XSS
function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Start
init();
