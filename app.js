import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged, updateProfile, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, collection, doc, onSnapshot, setDoc, updateDoc, increment, getDoc, query, serverTimestamp, addDoc, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// --- CONFIG ---
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : { apiKey: "demo", projectId: "demo" };
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'vdv-prod-v3';

// --- STATE ---
let currentUser = null;
let isAdmin = localStorage.getItem('vdv_admin') === 'true';

// --- DATA STRUCTURE (DUMMY FOR DEMO, BUT LOGIC READY) ---
const structureData = {
    5: {
        ketum: "Budi Santoso (2024)",
        sekum: "Siti Aminah",
        bendum: "Rizky Pratama",
        divisi: [
            { name: "Litigasi", members: ["Andi", "Bella", "Candra", "Dedi", "Eka"] },
            { name: "Kompetisi", members: ["Fajar", "Gina", "Hadi", "Indah", "Joko"] },
            { name: "Kaderisasi", members: ["Kiki", "Lina", "Mario", "Nina", "Oscar"] },
            { name: "Humas", members: ["Putri", "Qibil", "Rina", "Soni", "Tia"] },
            { name: "Danus", members: ["Umar", "Vivi", "Wawan", "Xena", "Yudi"] }
        ]
    },
    4: { ketum: "Alumni 2023", sekum: "-", bendum: "-", divisi: [] }, // Placeholder
    3: { ketum: "Alumni 2022", sekum: "-", bendum: "-", divisi: [] },
    2: { ketum: "Alumni 2021", sekum: "-", bendum: "-", divisi: [] },
    1: { ketum: "Kak Ridwan Pasorong (Founder)", sekum: "Perintis A", bendum: "Perintis B", divisi: [] }
};

const eventsData = [
    { id: 'vr', title: "Open Recruitment (VR)", date: "21 Agustus", desc: "Penerimaan Anggota Baru", active: true, gform: "https://forms.google.com/example" },
    { id: 'vmcc', title: "VMCC Internal", date: "23 November", desc: "Kompetisi Peradilan Semu Internal", active: false, gform: "#" },
    { id: 'nmcc', title: "NMCC Nasional", date: "21 Mei", desc: "Delegasi Nasional", active: false, gform: "#" },
    { id: 'hut', title: "Dies Natalis VDV", date: "1 Februari", desc: "Perayaan Ulang Tahun VDV", active: false, gform: "#" }
];

// --- MAIN LOGIC ---
window.app = {
    // Navigation
    nav: (page) => {
        document.querySelectorAll('.page-section').forEach(el => el.classList.add('hidden'));
        document.getElementById(page).classList.remove('hidden');
        document.getElementById('mobile-menu').classList.add('hidden');
        window.scrollTo({ top: 0, behavior: 'smooth' });

        document.querySelectorAll('.nav-link').forEach(btn => btn.classList.remove('active'));
        // Logic simple untuk active state navbar
        if(page === 'home') document.querySelector('button[onclick="app.nav(\'home\')"]').classList.add('active');
        if(page === 'structure') app.setPeriod(5); // Default latest
        if(window.lucide) window.lucide.createIcons();
    },

    toggleMobile: () => document.getElementById('mobile-menu').classList.toggle('hidden'),

    // --- ADMIN SYSTEM ---
    adminLogin: () => {
        const pass = prompt("Masukkan Passkey Admin:");
        if (pass === "vdv1februari2022") {
            localStorage.setItem('vdv_admin', 'true');
            isAdmin = true;
            alert("Akses Admin Diberikan! Fitur Keuangan & Edit Event terbuka.");
            app.checkAdminUI();
        } else {
            alert("Passkey Salah!");
        }
    },

    checkAdminUI: () => {
        if (isAdmin) {
            document.getElementById('finance-section').classList.remove('hidden');
            document.getElementById('admin-controls-calendar').classList.remove('hidden');
        }
    },

    adminAddEvent: () => {
        if(!isAdmin) return;
        const newDate = prompt("Ubah Tanggal Event (Contoh: 25 Desember):");
        if(newDate) alert("Tanggal berhasil diubah (Simulasi Database Update)");
    },

    // --- STRUCTURE LOGIC ---
    setPeriod: (period) => {
        document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
        event.target.classList.add('active');
        
        const data = structureData[period];
        const container = document.getElementById('org-chart');
        
        if (!data) return;

        let html = `
            <div class="flex flex-col items-center gap-8 animate-enter">
                <!-- Top Leaders -->
                <div class="flex flex-col items-center gap-4 w-full">
                    <div class="glass-card p-4 border-vdv-gold text-vdv-gold font-bold w-64 text-center shadow-[0_0_20px_rgba(212,175,55,0.3)]">
                        <div class="text-xs text-gray-400 uppercase mb-1">Ketua Umum</div>
                        ${data.ketum}
                    </div>
                    <div class="w-0.5 h-8 bg-gray-600"></div>
                    <div class="flex gap-8">
                        <div class="org-node w-48">
                            <div class="text-[10px] text-gray-400 uppercase">Sekretaris</div>
                            <div class="text-sm font-bold text-white">${data.sekum}</div>
                        </div>
                        <div class="org-node w-48">
                            <div class="text-[10px] text-gray-400 uppercase">Bendahara</div>
                            <div class="text-sm font-bold text-white">${data.bendum}</div>
                        </div>
                    </div>
                </div>

                <div class="w-full h-0.5 bg-gray-700 my-4 max-w-3xl"></div>

                <!-- Divisions -->
                <div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 w-full">
                    ${data.divisi.length > 0 ? data.divisi.map(div => `
                        <div class="bg-vdv-green/20 border border-vdv-green p-4 rounded-xl">
                            <h4 class="text-vdv-gold font-bold text-center mb-3 border-b border-gray-700 pb-2">${div.name}</h4>
                            <ul class="text-xs text-gray-300 space-y-2 text-center">
                                ${div.members.map(m => `<li>${m}</li>`).join('')}
                            </ul>
                        </div>
                    `).join('') : '<div class="col-span-full text-center text-gray-500">Data anggota periode ini diarsipkan (hanya pimpinan).</div>'}
                </div>
            </div>
        `;
        container.innerHTML = html;
    },

    // --- CALENDAR LOGIC ---
    renderEvents: () => {
        const listContainer = document.getElementById('event-list');
        listContainer.innerHTML = eventsData.map(ev => `
            <div onclick="app.showEventDetail('${ev.id}')" class="glass-card p-4 rounded-xl cursor-pointer hover:bg-vdv-gold/10 transition border-l-4 ${ev.active ? 'border-vdv-gold' : 'border-gray-600'}">
                <div class="flex justify-between items-center">
                    <div>
                        <h4 class="font-bold text-white">${ev.title}</h4>
                        <p class="text-xs text-vdv-gold">${ev.date}</p>
                    </div>
                    ${ev.active ? '<span class="px-2 py-1 bg-green-900 text-green-300 text-[10px] rounded animate-pulse">OPEN</span>' : ''}
                </div>
            </div>
        `).join('');
    },

    showEventDetail: (id) => {
        const ev = eventsData.find(e => e.id === id);
        const container = document.getElementById('event-detail-view');
        container.innerHTML = `
            <div class="text-center animate-enter">
                <h2 class="text-3xl font-serif font-bold text-vdv-gold mb-2">${ev.title}</h2>
                <div class="text-5xl font-black text-white mb-6">${ev.date}</div>
                <p class="text-gray-300 mb-8 max-w-md mx-auto">${ev.desc}</p>
                ${ev.active 
                    ? `<a href="${ev.gform}" target="_blank" class="btn-primary">Daftar Sekarang</a>` 
                    : `<button class="btn-secondary opacity-50 cursor-not-allowed">Pendaftaran Belum Dibuka</button>`
                }
                ${isAdmin ? `<div class="mt-8 pt-4 border-t border-gray-700 text-xs text-red-400">Admin Control: <button onclick="app.adminAddEvent()" class="underline">Ubah Data</button></div>` : ''}
            </div>
        `;
    },

    // --- GALLERY LOGIC ---
    switchGallery: (type) => {
        document.querySelectorAll('.gallery-tab').forEach(t => t.classList.remove('active'));
        event.target.classList.add('active');
        
        const container = document.getElementById('gallery-content');
        if (type === 'NMCC') {
            container.innerHTML = `
                <div class="glass-card rounded-2xl overflow-hidden group">
                    <div class="h-48 bg-gray-800 relative">
                        <div class="absolute inset-0 flex items-center justify-center text-gray-600">FOTO DELEGASI</div>
                        <div class="absolute top-2 right-2 bg-vdv-gold text-black text-xs font-bold px-2 py-1 rounded">JUARA 1</div>
                    </div>
                    <div class="p-6">
                        <h4 class="font-bold text-white mb-2">Delegasi NMCC Piala Bismar Siregar</h4>
                        <p class="text-xs text-gray-400 mb-4">Juara Umum & Berkas Terbaik (2023)</p>
                        <div class="text-xs text-gray-500 space-y-1">
                            <p><strong>Ketua:</strong> Ahmad Dhani</p>
                            <p><strong>Anggota:</strong> 15 Orang (Tim Riset & Pemberkasan)</p>
                        </div>
                    </div>
                </div>
                <!-- Tambahkan item lain disini -->
            `;
        } else {
            container.innerHTML = `
                <div class="glass-card rounded-2xl overflow-hidden">
                    <div class="h-48 bg-gray-800 relative"><div class="absolute inset-0 flex items-center justify-center text-gray-600">FOTO VR GEN 5</div></div>
                    <div class="p-6">
                        <h4 class="font-bold text-white">Recruitment Gen 5 (2024)</h4>
                        <p class="text-xs text-gray-400">Jumlah Peserta: 120 Orang</p>
                    </div>
                </div>
            `;
        }
    },

    // --- AUTH & DB LOGIC ---
    handleUserLogin: async (e) => {
        e.preventDefault();
        const name = document.getElementById('login-name').value;
        if(!name) return;

        try {
            if(!auth.currentUser) await signInAnonymously(auth);
            await updateProfile(auth.currentUser, { displayName: name });
            
            // Save to DB (Permanent Record)
            const userRef = doc(db, `artifacts/${appId}/public/data/users`, auth.currentUser.uid);
            await setDoc(userRef, {
                name: name,
                lastLogin: serverTimestamp(),
                status: 'online'
            }, { merge: true });

            document.getElementById('login').classList.add('hidden');
            alert("Selamat Datang, " + name);
        } catch(err) { alert("Error Login: " + err.message); }
    },

    checkUser: () => {
        onAuthStateChanged(auth, (user) => {
            currentUser = user;
            const widget = document.getElementById('auth-widget');
            
            if (user && user.displayName) {
                widget.innerHTML = `
                    <div class="text-right mr-3">
                        <div class="text-[10px] text-vdv-gold uppercase">Halo, Anggota</div>
                        <div class="text-sm font-bold text-white">${user.displayName}</div>
                    </div>
                    <button onclick="app.logout()" class="text-red-500 hover:text-white"><i data-lucide="log-out"></i></button>
                `;
            } else {
                widget.innerHTML = `<button onclick="document.getElementById('login').classList.remove('hidden')" class="btn-primary py-2 px-4 text-xs">Login</button>`;
            }
        });
    },

    logout: async () => {
        await signOut(auth);
        window.location.reload();
    }
};

// --- INIT LISTENERS ---
// 1. Realtime Member Count & List
const usersRef = collection(db, `artifacts/${appId}/public/data/users`);
const q = query(usersRef, orderBy('lastLogin', 'desc'), limit(50));

onSnapshot(q, (snapshot) => {
    const total = snapshot.size; // Total documents
    document.getElementById('total-members-count').innerText = total;
    document.getElementById('online-members-count').innerText = Math.floor(total * 0.8); // Simulasi online

    // Update Table in Member Section (if user views it)
    const tbody = document.getElementById('member-table-body');
    if (tbody) {
        tbody.innerHTML = snapshot.docs.map(d => {
            const u = d.data();
            return `<tr class="border-b border-gray-800 hover:bg-white/5">
                <td class="py-3 font-bold text-white">${u.name}</td>
                <td class="py-3 text-green-400">Terdaftar</td>
                <td class="py-3 text-gray-500 text-xs">Baru Saja</td>
            </tr>`;
        }).join('');
    }
});

// 2. Finance Dummy Data
const financeBody = document.getElementById('finance-table-body');
if (financeBody) {
    financeBody.innerHTML = `
        <tr class="border-b border-gray-700"><td>20 Nov</td><td>Kas Anggota</td><td class="text-green-400">+500.000</td></tr>
        <tr class="border-b border-gray-700"><td>15 Nov</td><td>Cetak Proposal NMCC</td><td class="text-red-400">-250.000</td></tr>
    `;
}

// Initial Run
app.checkAdminUI();
app.renderEvents();
app.checkUser();
if(window.lucide) window.lucide.createIcons();