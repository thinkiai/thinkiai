const SUPABASE_URL = "https://ywnnfvmyqiftjdwrtvts.supabase.co"; 
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl3bm5mdm15cWlmdGpkd3J0dnRzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkyMDcxMzMsImV4cCI6MjA5NDc4MzEzM30.GdUhICvaoDA0mUrn_6Ic6uJojh85w046yCGhObD285w";

const supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let currentUser = null;
let accessToken = null;
let authMode = "login";
let attachedImageBase64 = null;
let userPlanStatus = 'free'; 
let currentChatId = crypto.randomUUID(); 
let loadedMessagesArray = [];

function toggleSidebarMenu() {
    const sidebar = document.getElementById('thinki-sidebar') || document.querySelector('.sidebar');
    if (sidebar) sidebar.classList.toggle('collapsed');
}
window.toggleSidebarMenu = toggleSidebarMenu;

if (supabaseClient) {
    supabaseClient.auth.onAuthStateChange((event, session) => {
        const loginBtn = document.getElementById('login-btn');
        const welcomeTxt = document.getElementById('user-welcome');
        const logoutBtn = document.getElementById('logout-btn');

        if (session) {
            currentUser = session.user;
            accessToken = session.access_token;
            userPlanStatus = 'free';
            if (event === 'PASSWORD_RECOVERY') openAuth('update');
            if (loginBtn) loginBtn.style.display = 'none';
            if (welcomeTxt) {
                welcomeTxt.style.display = 'inline';
                welcomeTxt.innerText = currentUser.email.toLowerCase() === 'divanonetheless@gmail.com' ? "Welcome, Creator 👑" : `Hi, ${currentUser.email.split('@')[0]}`;
            }
            if (logoutBtn) logoutBtn.style.display = 'inline';
            
            if (currentUser.email.toLowerCase() === 'divanonetheless@gmail.com') {
                userPlanStatus = 'pro';
            }
            
            renderSidebarSessions();
            loadChatHistory();
        } else {
            currentUser = null;
            accessToken = null;
            loadedMessagesArray = [];
            currentChatId = crypto.randomUUID();
            document.getElementById('history-sidebar-list').replaceChildren();
            userPlanStatus = 'free';
            if (loginBtn) loginBtn.style.display = 'inline';
            if (welcomeTxt) welcomeTxt.style.display = 'none';
            if (logoutBtn) logoutBtn.style.display = 'none';
            
            const chatContainer = document.getElementById('chat-container');
            if (chatContainer) chatContainer.innerHTML = `<div style="color: #9ca3af; text-align: center; margin-top: 20px;">Please sign in to chat.</div>`;
        }
    });
}

window.handleLogout = async function() {
    if (supabaseClient) {
        await supabaseClient.auth.signOut();
        alert("Signed out successfully! 👋");
        location.reload();
    }
};

// 💳 GLOBAL STRIPE REDIRECT (Can be linked to any upgrade button)
window.redirectToStripe = function() { alert("Payments are disabled in this security preview."); };

// 📂 FILE UPLOAD INTERCEPT
window.triggerFileUpload = function() { alert("File uploads are not enabled in this security preview yet."); };

async function renderSidebarSessions() {
    if (!supabaseClient || !currentUser) return;
    const sidebarList = document.getElementById('history-sidebar-list');
    if (!sidebarList) return;

    try {
        const { data, error } = await supabaseClient
            .from('messages')
            .select('chat_id, chat_title, created_at')
            .order('created_at', { ascending: false });

        if (error) throw error;

        const uniqueChats = [];
        const seenIds = new Set();
        data.forEach(item => {
            if (!seenIds.has(item.chat_id)) {
                seenIds.add(item.chat_id);
                uniqueChats.push(item);
            }
        });

        sidebarList.innerHTML = '';
        uniqueChats.forEach(chat => {
            const chatBtn = document.createElement('button');
            chatBtn.innerText = chat.chat_title || "Saved Chat Session";
            Object.assign(chatBtn.style, {
                width: "100%", padding: "10px", background: chat.chat_id === currentChatId ? "#3b82f6" : "transparent",
                border: "none", borderRadius: "6px", color: "white", textAlign: "left", cursor: "pointer",
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: "4px"
            });

            chatBtn.onclick = () => {
                currentChatId = chat.chat_id;
                renderSidebarSessions();
                loadChatHistory();
                if (window.innerWidth <= 768) toggleSidebarMenu();
            };
            sidebarList.appendChild(chatBtn);
        });
    } catch(err) { console.error(err); }
}

window.createNewChatSession = function() {
    const chatContainer = document.getElementById('chat-container');
    currentChatId = crypto.randomUUID();
    loadedMessagesArray = [];
    if (chatContainer) chatContainer.innerHTML = `<div style="color: #9ca3af; text-align: center; margin-top: 20px;">Started a fresh stream. Say hi!</div>`;
    renderSidebarSessions();
    if (window.innerWidth <= 768) toggleSidebarMenu();
};

async function loadChatHistory() {
    if (!supabaseClient || !currentUser) return;
    const chatContainer = document.getElementById('chat-container');
    if (!chatContainer) return;

    try {
        const { data: pastMessages, error } = await supabaseClient
            .from('messages')
            .select('*')
            .eq('chat_id', currentChatId)
            .order('created_at', { ascending: true });

        if (error) throw error;
        loadedMessagesArray = pastMessages || [];

        chatContainer.innerHTML = ''; 
        if (loadedMessagesArray.length > 0) {
            loadedMessagesArray.forEach(msg => {
                const msgDiv = document.createElement('div');
                msgDiv.style.margin = "12px 0";
                
                if (msg.sender === 'user') {
                    msgDiv.textContent = "You: " + msg.message_text;
                } else {
                    msgDiv.textContent = "Thinki AI: " + msg.message_text;
                    msgDiv.style.color = "#60a5fa";
                    appendActionButtons(msgDiv, msg.message_text);
                }
                chatContainer.appendChild(msgDiv);
            });
            chatContainer.scrollTop = chatContainer.scrollHeight;
        } else {
            chatContainer.innerHTML = `<div style="color: #9ca3af; text-align: center; margin-top: 20px;">No messages yet.</div>`;
        }
    } catch (err) { console.error(err); }
}

function appendActionButtons(containerDiv, plainText) {
    const actionBar = document.createElement('div');
    Object.assign(actionBar.style, {
        display: 'flex', gap: '14px', marginTop: '6px', paddingLeft: '75px', color: '#94a3b8', fontSize: '14px'
    });

    for (const [label, action] of [['🔄 Regenerate', () => window.regenerateLastMessage()], ['📋 Copy', () => window.copyToClipboard(plainText)]]) { const b = document.createElement('button'); b.textContent = label; b.onclick = action; actionBar.appendChild(b); }
    containerDiv.appendChild(actionBar);
}

window.copyToClipboard = function(text) {
    navigator.clipboard.writeText(text);
    alert("Copied response text perfectly to clipboard! 📋✨");
};

window.regenerateLastMessage = function() {
    const inputField = document.getElementById('userInput');
    if(loadedMessagesArray.length > 0) {
        const lastUserMsg = [...loadedMessagesArray].reverse().find(m => m.sender === 'user');
        if (lastUserMsg && inputField) {
            inputField.value = lastUserMsg.message_text;
            sendMessage();
        }
    }
};

async function saveMessageToSupabase(sender, text, base64Image = null) {
    if (!supabaseClient || !currentUser) return;
    let dynamicTitle = text.substring(0, 25);
    if(text.length > 25) dynamicTitle += '...';

    try {
        const { data, error } = await supabaseClient.from('messages').insert([{
            user_id: currentUser.id, user_email: currentUser.email, sender: sender,
            message_text: text, image_url: base64Image, chat_id: currentChatId, chat_title: dynamicTitle
        }]).select();
        if (data) loadedMessagesArray.push(data[0]);
    } catch (err) { console.error(err); }
}

async function sendMessage() {
    const inputField = document.getElementById('userInput');
    const chatContainer = document.getElementById('chat-container');
    if (!inputField || !chatContainer) return;
    if (!currentUser || !accessToken) { alert("Please sign in first."); return; }

    let messageText = inputField.value;
    if (!messageText.trim() && !attachedImageBase64) return;

    const userEmail = currentUser ? currentUser.email.toLowerCase() : '';
    if (chatContainer.innerText.includes("Started a fresh stream") || chatContainer.innerText.includes("No messages yet")) {
        chatContainer.innerHTML = '';
    }

    const userDiv = document.createElement('div');
    userDiv.style.margin = "12px 0";
    userDiv.textContent = "You: " + messageText;
    chatContainer.appendChild(userDiv);
    inputField.value = '';

    // Cleaned up array copy to prevent breaking the layout or tone mechanics
    const historyPayload = [...loadedMessagesArray];

    await saveMessageToSupabase('user', messageText, attachedImageBase64);
    renderSidebarSessions();

    try {
       const response = await fetch('/api/route', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
            body: JSON.stringify({
                message: messageText,
                email: userEmail,
                isCreator: (userEmail === 'divanonetheless@gmail.com'),
                history: historyPayload
            })
        });
        
        const data = await response.json();
        if (!response.ok) { alert(data.text || "Request failed"); return; }
        let aiReplyText = data.text || "No response text found.";
        
        const aiDiv = document.createElement('div');
        aiDiv.style.margin = "8px 0";
        aiDiv.textContent = "Thinki AI: " + aiReplyText;
        aiDiv.style.color = "#60a5fa";
        
        appendActionButtons(aiDiv, aiReplyText);
        chatContainer.appendChild(aiDiv);
        
        await saveMessageToSupabase('ai', aiReplyText);
        renderSidebarSessions();
        chatContainer.scrollTop = chatContainer.scrollHeight;
    } catch (err) { console.error(err); }
}
window.sendMessage = sendMessage;

document.addEventListener("DOMContentLoaded", () => {
    const sidebar = document.getElementById("thinki-sidebar") || document.querySelector(".sidebar");
    if (sidebar) sidebar.classList.add("collapsed");
    
});

function openAuth(mode) {
    authMode = mode;
    document.getElementById('auth-title').textContent = ({login:'Welcome to ThinkiAI',signup:'Create your free account',reset:'Reset your password',update:'Choose a new password'})[mode];
    document.getElementById('auth-description').textContent = ({login:'Your intelligent AI assistant',signup:'Get started with ThinkiAI.',reset:'Enter your email to receive a recovery link.',update:'Choose a unique password with at least 12 characters.'})[mode];
    document.getElementById('auth-submit').textContent = ({login:'Sign In',signup:'Create Free Account',reset:'Send Reset Link',update:'Save New Password'})[mode];
    document.getElementById('auth-forgot').hidden = mode !== 'login';
    document.getElementById('auth-switch').hidden = mode !== 'login';
    document.getElementById('auth-back').hidden = !['signup','reset'].includes(mode);
    document.getElementById('email-label').hidden = mode === 'update';
    document.getElementById('password-label').hidden = mode === 'reset';
    document.getElementById('auth-email').required = mode !== 'update';
    const pw = document.getElementById('auth-password'); pw.required = mode !== 'reset'; pw.value = ''; pw.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    hideAuthPassword();
    document.getElementById('auth-status').textContent = '';
    const dialog = document.getElementById('auth-dialog'); if (!dialog.open) dialog.showModal();
}
function hideAuthPassword() {
    const pw = document.getElementById('auth-password');
    const toggle = document.getElementById('auth-toggle');
    pw.type = 'password'; toggle.textContent = 'Show'; toggle.setAttribute('aria-label','Show password'); toggle.setAttribute('aria-pressed','false');
}
document.getElementById('auth-toggle').addEventListener('click', () => {
    const pw = document.getElementById('auth-password');
    const toggle = document.getElementById('auth-toggle');
    if (pw.type === 'text') return hideAuthPassword();
    pw.type = 'text'; toggle.textContent = 'Hide'; toggle.setAttribute('aria-label','Hide password'); toggle.setAttribute('aria-pressed','true');
});
document.getElementById('auth-dialog').addEventListener('close', () => {
    document.getElementById('auth-password').value = ''; hideAuthPassword();
});
window.openAuth = openAuth;
window.handleLogin = () => openAuth('login');
document.getElementById('auth-form').addEventListener('submit', async e => {
    e.preventDefault(); const status = document.getElementById('auth-status'); const btn = document.getElementById('auth-submit'); btn.disabled = true;
    const controls = [...document.querySelectorAll('#auth-dialog button')]; controls.forEach(b => b.disabled = true);
    const email = document.getElementById('auth-email').value.trim(); const password = document.getElementById('auth-password').value;
    try {
        if (['signup','update'].includes(authMode) && password.length < 12) throw Error('Use at least 12 characters and a unique password.');
        let result;
        if (authMode === 'login') result = await supabaseClient.auth.signInWithPassword({email,password});
        if (authMode === 'signup') result = await supabaseClient.auth.signUp({email,password,options:{emailRedirectTo:location.origin+'/'}});
        if (authMode === 'reset') result = await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/'});
        if (authMode === 'update') result = await supabaseClient.auth.updateUser({password});
        if (result.error) throw result.error;
        if (authMode === 'reset' || authMode === 'signup') status.textContent = 'Check your email for the next step.';
        else document.getElementById('auth-dialog').close();
    } catch(err) { status.textContent = err.message; } finally { controls.forEach(b => b.disabled = false); document.getElementById('auth-password').value = ''; hideAuthPassword(); }
});
window.downloadChatHistory = function() { const blob = new Blob([loadedMessagesArray.map(m => m.sender + ': ' + m.message_text).join('\n\n')],{type:'text/plain'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='thinkiai-chat.txt'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); };
// 🎙️ VOICE INPUT HANLDER (Web Speech API)
window.startVoiceInput = function() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        alert("Settings Check: Your current browser doesn't support speech recognition. Please try using Google Chrome or Safari! 🎙️");
        return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    const micButton = document.querySelector('button[onclick="startVoiceInput()"]');
    const originalText = micButton ? micButton.innerText : "🎙️ Mic";
    
    if (micButton) {
        micButton.innerText = "🛑 Listening...";
        micButton.style.background = "#ef4444"; // Turn button red while recording
    }

    recognition.start();

    recognition.onresult = function(event) {
        const transcript = event.results[0][0].transcript;
        const inputField = document.getElementById('userInput');
        if (inputField) {
            // Append the spoken text to whatever is already typed
            if (inputField.value.trim() !== "") {
                inputField.value += " " + transcript;
            } else {
                inputField.value = transcript;
            }
        }
    };

    recognition.onerror = function(event) {
        console.error("Speech recognition error error: ", event.error);
        alert(`Mic issue noticed: ${event.error}. Please ensure microphone permissions are granted to this site!`);
    };

    recognition.onend = function() {
        if (micButton) {
            micButton.innerText = originalText;
            micButton.style.background = "#4b5563"; // Revert button back to grey
        }
    };
};
