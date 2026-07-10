function login() {
    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;
    let role = document.getElementById("role").value;

    fetch("http://127.0.0.1:5000/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email: email,
            password: password,
            role: role   // ✅ ADD THIS
        })
    })
    .then(res => res.json())
    .then(data => {
    console.log(data);

    if (data.id) {
        alert("Login Success ✅");
        localStorage.setItem("user", JSON.stringify(data));

        // ✅ ROLE BASED REDIRECT
        if (data.role === "police") {
            window.location.href = "police.html";
        } else {
            window.location.href = "dashboard.html";
        }

    } else {
        alert("Invalid Login ❌");
    }
    });
}

// MAP
const policeStations = [
    { name: 'Whitefield Police Station', lat: 12.9698, lng: 77.7499, address: 'Whitefield, East Bangalore' },
    { name: 'Marathahalli Police Station', lat: 12.9352, lng: 77.6869, address: 'Marathahalli, East Bangalore' },
    { name: 'Indiranagar Police Station', lat: 12.9716, lng: 77.6412, address: 'Indiranagar, East Bangalore' },
    { name: 'Koramangala Police Station', lat: 12.9352, lng: 77.6245, address: 'Koramangala, South Bangalore' },
    { name: 'Jayanagar Police Station', lat: 12.9352, lng: 77.5945, address: 'Jayanagar, South Bangalore' },
    { name: 'Yelahanka Police Station', lat: 13.0892, lng: 77.5915, address: 'Yelahanka, North Bangalore' }
];
let mapInstance = null;
let markerInstance = null;
let selectedLocationCoords = null;
let sosActive = false;

function calculateDistance(lat1, lng1, lat2, lng2) {
    const toRad = value => value * Math.PI / 180;
    const R = 6371; // Earth radius in km
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function getNearestPoliceStation(lat, lng) {
    let nearest = policeStations[0];
    let minDistance = Infinity;

    policeStations.forEach(station => {
        let distance = calculateDistance(lat, lng, station.lat, station.lng);
        if (distance < minDistance) {
            minDistance = distance;
            nearest = station;
        }
    });

    return nearest;
}

function getStationForLocation(location) {
    const text = (location || "").toLowerCase();
    const stationKeywords = [
        { keywords: ["whitefield", "wf", "itpl", "airport road"], station: policeStations[0] },
        { keywords: ["marathahalli", "mara", "outer ring", "marathon"], station: policeStations[1] },
        { keywords: ["indiranagar", "indira", "10th block", "100 ft"], station: policeStations[2] },
        { keywords: ["koramangala", "kora", "garuda mall", "forum"], station: policeStations[3] },
        { keywords: ["jayanagar", "jaya", "1st block", "4th block"], station: policeStations[4] },
        { keywords: ["yelahanka", "yela", "north bangalore", "itanagar"], station: policeStations[5] }
    ];

    for (let item of stationKeywords) {
        if (item.keywords.some(keyword => text.includes(keyword))) {
            return item.station;
        }
    }

    return policeStations[2]; // Default to Indiranagar
}

function displayAssignedStationInForm(station) {
    const stationDiv = document.getElementById("assignedStation");
    if (stationDiv) {
        stationDiv.innerHTML = `<div style="padding: 12px; border-radius: 8px; background: #e7f6ff; border: 1px solid #b3e5ff; margin-top: 15px;">
            <strong>✓ Assigned Police Station:</strong> ${station.name}<br>
            <small>${station.address}</small>
        </div>`;
    }
}

function showMap() {
    const mapContainer = document.getElementById("map");
    mapContainer.style.display = "block";
    
    if (mapInstance) return;
    
    navigator.geolocation.getCurrentPosition(pos => {
        let lat = pos.coords.latitude;
        let lng = pos.coords.longitude;
        selectedLocationCoords = { lat, lng };

        mapInstance = new google.maps.Map(mapContainer, {
            center: {lat, lng},
            zoom: 14
        });

        markerInstance = new google.maps.Marker({
            position: {lat, lng},
            map: mapInstance,
            draggable: true
        });

        // Click on map to set location
        mapInstance.addListener('click', (e) => {
            let clickedLat = e.latLng.lat();
            let clickedLng = e.latLng.lng();
            selectedLocationCoords = { lat: clickedLat, lng: clickedLng };
            
            markerInstance.setPosition({lat: clickedLat, lng: clickedLng});
            
            // Get address from coordinates
            let geocoder = new google.maps.Geocoder();
            geocoder.geocode({location: {lat: clickedLat, lng: clickedLng}}, (results, status) => {
                if (status === 'OK' && results[0]) {
                    document.getElementById("location").value = results[0].formatted_address;
                }
            });
        });

        // Update location when marker is dragged
        markerInstance.addListener('dragend', () => {
            let pos = markerInstance.getPosition();
            selectedLocationCoords = { lat: pos.lat(), lng: pos.lng() };
            let geocoder = new google.maps.Geocoder();
            geocoder.geocode({location: pos}, (results, status) => {
                if (status === 'OK' && results[0]) {
                    document.getElementById("location").value = results[0].formatted_address;
                }
            });
        });
    });
}
function goRegister() {
    window.location.href = "register.html";
}

function togglePoliceCodeField() {
    const role = document.getElementById("role").value;
    const policeCode = document.getElementById("policeCode");
    if (role === "police") {
        policeCode.style.display = "block";
        policeCode.placeholder = "Police registration code";
    } else {
        policeCode.style.display = "none";
        policeCode.value = "";
    }
}

function register() {
    let name = document.getElementById("name").value;
    let email = document.getElementById("email").value;
    let phone = document.getElementById("phone").value;
    let password = document.getElementById("password").value;
    let role = document.getElementById("role").value.toLowerCase();
    let policeCode = document.getElementById("policeCode").value;

    if (role === "police" && !policeCode.trim()) {
        alert("Police registration requires a valid security code.");
        return;
    }

    // Email validation: must end with @gmail.com
    if (!email.toLowerCase().endsWith("@gmail.com")) {
        alert("Registration failed: Please enter a valid Gmail address (ending in @gmail.com).");
        return;
    }

    // Phone validation: must be exactly 10 digits
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(phone)) {
        alert("Registration failed: Please enter a valid 10-digit phone number.");
        return;
    }

    // Password validation: minimum 6 characters
    if (password.length < 6) {
        alert("Registration failed: Password must be at least 6 characters long.");
        return;
    }

    fetch("http://127.0.0.1:5000/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: name,
            email: email,
            phone: phone,
            password: password,
            role: role,
            police_code: policeCode
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.message === "Police code invalid") {
            alert("Police registration failed: invalid police code.");
            return;
        }
        alert("Registered Successfully ✅");
        window.location.href = "index.html";
    })
    .catch(error => {
        alert("Registration failed: " + error.message);
    });
}
function submitComplaint() {
    let currentUser = JSON.parse(localStorage.getItem("user") || "null");
    if (!currentUser || !currentUser.id) {
        alert("Please login before submitting a complaint.");
        return;
    }

    let desc = document.getElementById("desc").value;
    let location = document.getElementById("location").value;
    let priority = document.getElementById("priority").value;
    let category = document.getElementById("category").value;
    
    if (!desc || !location || !priority || !category) {
        alert("Please fill in all required fields!");
        return;
    }
    
    const processSubmit = (liveLocStr) => {
        // Find the nearest police station
        let nearestStation = null;
        
        if (selectedLocationCoords) {
            nearestStation = getNearestPoliceStation(selectedLocationCoords.lat, selectedLocationCoords.lng);
        } else {
            nearestStation = getStationForLocation(location);
        }

        fetch("http://127.0.0.1:5000/complaint", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                user_id: currentUser.id,
                description: desc,
                location: location,
                live_location: liveLocStr,
                priority: priority,
                category: category,
                image: "",
                assigned_station: nearestStation.name
            })
        })
        .then(res => {
            console.log("Response status:", res.status);
            return res.json().then(data => ({ status: res.status, data: data }));
        })
        .then(response => {
            console.log("Response data:", response.data);
            if (response.status !== 200 && response.status !== 201) {
                throw new Error(response.data.message || `Server error: ${response.status}`);
            }
            if (response.data.success === false) {
                throw new Error(response.data.message || "Complaint submission failed");
            }
            
            alert("✅ Complaint Submitted Successfully!");
            
            // Display assigned station information
            displayAssignedStationToUser(nearestStation, location);
            displayAssignedStationInForm(nearestStation);
            
            // Clear form inputs
            document.getElementById("desc").value = "";
            document.getElementById("location").value = "";
            document.getElementById("priority").value = "";
            document.getElementById("category").value = "";
            document.getElementById("image").value = "";
            
            // Hide map
            document.getElementById("map").style.display = "none";
            selectedLocationCoords = null;
            loadComplaints();
        })
        .catch(error => {
            console.error("Detailed error:", error);
            alert("❌ Error: " + error.message);
        });
    };

    if (navigator.geolocation && !selectedLocationCoords) {
        navigator.geolocation.getCurrentPosition(pos => {
            let liveLocStr = `${pos.coords.latitude},${pos.coords.longitude}`;
            processSubmit(liveLocStr);
        }, err => {
            console.warn("Could not get live location automatically:", err);
            processSubmit("");
        }, { timeout: 5000 });
    } else {
        let liveLocStr = selectedLocationCoords ? `${selectedLocationCoords.lat},${selectedLocationCoords.lng}` : "";
        processSubmit(liveLocStr);
    }
}

// Display assigned station information to the user
function displayAssignedStationToUser(station, complaintLocation) {
    // Show the station card
    const stationCard = document.getElementById("stationCard");
    if (stationCard) {
        stationCard.style.display = "block";
        
        // Populate station details
        document.getElementById("stationName").textContent = station.name;
        document.getElementById("stationAddress").textContent = station.address;
        document.getElementById("stationContact").textContent = "📞 1100 / 100";
        document.getElementById("stationStatus").textContent = "✓ Active";
        
        // Calculate distance if we have GPS coordinates
        if (selectedLocationCoords) {
            const distance = calculateDistance(
                selectedLocationCoords.lat, 
                selectedLocationCoords.lng, 
                station.lat, 
                station.lng
            );
            document.getElementById("stationDistance").textContent = `${distance.toFixed(2)} km away`;
        } else {
            document.getElementById("stationDistance").textContent = "Nearby - Based on address matching";
        }
        
        // Scroll to station card
        setTimeout(() => {
            stationCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 500);
    }
}

function sendSOS() {
    const sosBtn = document.querySelector('.sos-btn');
    const sosStatus = document.getElementById('sosStatus');

    if (sosActive) {
        sosStatus.innerHTML = `<div style="padding: 12px; border-radius: 8px; background: #fff4e5; border: 1px solid #ffcc80;">SOS is already active. Please wait for the response timer to finish.</div>`;
        return;
    }

    sosActive = true;
    sosBtn.disabled = true;
    sosBtn.style.opacity = '0.7';
    sosBtn.textContent = 'SOS SENT';
    sosStatus.innerHTML = `<div style="padding: 12px; border-radius: 8px; background: #ffe6e6; border: 1px solid #ff9f9f; color: #8a1f1f;"><strong>🚨 Police alert sent immediately!</strong><br>Dispatch teams have been notified while we confirm your location.</div>`;
    alert('🚨 Immediate police alert sent! Stay safe while help is on the way.');

    const completeSOS = (station, method, lat=null, lng=null) => {
        const message = `✅ SOS sent to <strong>${station.name}</strong><br>${station.address}<br>Mode: ${method}<br><strong>Response team alerted.</strong>`;
        sosStatus.innerHTML = `
            <div style="padding: 14px; border-radius: 10px; background: #f0f9ff; border: 1px solid #94d7ff; color: #0f4c81;">
                <div style="font-weight: 700; margin-bottom: 8px;">Emergency alert delivered</div>
                <div style="margin-bottom: 10px;">${message}</div>
                <div id="sosCountdown" style="font-size: 13px; color: #555;">Re-activate SOS after <strong>30</strong> seconds.</div>
            </div>
        `;

        let currentUser = JSON.parse(localStorage.getItem("user") || "null");
        if (currentUser && currentUser.id) {
            let liveLocStr = (lat && lng) ? `${lat},${lng}` : "";
            fetch("http://127.0.0.1:5000/complaint", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_id: currentUser.id,
                    description: `🚨 EMERGENCY SOS ALERT! Immediate police response requested. (Mode: ${method})`,
                    location: document.getElementById('location')?.value || station.address,
                    live_location: liveLocStr,
                    priority: "High",
                    category: "Other",
                    image: "",
                    assigned_station: station.name
                })
            }).then(res => res.json()).then(data => {
                console.log("SOS Logged to Database", data);
                if(window.location.pathname.includes("dashboard.html")) {
                    loadComplaints();
                }
            }).catch(err => console.error("SOS Error:", err));
        }

        let countdown = 30;
        const timer = setInterval(() => {
            countdown -= 1;
            const countdownNode = document.getElementById('sosCountdown');
            if (countdownNode) {
                countdownNode.innerHTML = `Re-activate SOS after <strong>${countdown}</strong> seconds.`;
            }
            if (countdown <= 0) {
                clearInterval(timer);
                sosActive = false;
                sosBtn.disabled = false;
                sosBtn.style.opacity = '1';
                sosBtn.textContent = 'SEND SOS';
                sosStatus.innerHTML = `
                    <div style="padding: 12px; border-radius: 8px; background: #e7ffef; border: 1px solid #b5f2c8; color: #225d32;">
                        <strong>SOS ready again.</strong> Click the button if you need to resend the emergency alert.
                    </div>`;
            }
        }, 1000);
    };

    const onGeoSuccess = (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        selectedLocationCoords = { lat, lng };
        const station = getNearestPoliceStation(lat, lng);
        completeSOS(station, 'Live GPS Location', lat, lng);
    };

    const onGeoError = () => {
        const locationText = document.getElementById('location')?.value || '';
        const station = getStationForLocation(locationText || 'central');
        completeSOS(station, 'Fallback Address');
    };

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(onGeoSuccess, onGeoError, { timeout: 10000 });
    } else {
        onGeoError();
    }
}

// Track if chatbot was opened before
let chatbotOpened = false;

// Toggle Chatbot Visibility
function toggleChatbot() {
    const chatbotModal = document.getElementById("chatbotModal");
    const chatbotIcon = document.getElementById("chatbotIcon");
    const chatBox = document.getElementById("chat");
    
    if (chatbotModal.style.display === "none") {
        chatbotModal.style.display = "block";
        chatbotIcon.style.transform = "rotate(180deg)";
        
        // Show initial greeting with requirements on first open
        if (!chatbotOpened) {
            chatbotOpened = true;
            const timestamp = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            
            chatBox.innerHTML = `
                <div style="margin-bottom: 12px; padding: 12px; background: linear-gradient(135deg, #e8f0ff 0%, #f0f8ff 100%); border-radius: 8px; border-left: 4px solid #11998e; box-shadow: 0 2px 5px rgba(0,0,0,0.08);">
                    <strong style="color: #11998e; font-size: 14px;">🤖 Police Bot • ${timestamp}</strong>
                    <p style="margin: 8px 0 0 0; color: #333; white-space: pre-wrap; font-size: 13px; line-height: 1.5;">👋 Welcome to Police Assistant Bot!

I'm here to help you. What do you need today?

📋 SELECT YOUR REQUIREMENT:
1. File a Complaint
2. Emergency Assistance (SOS)
3. Track Complaint Status
4. Safety Information
5. How to Use Features
6. Contact Information

Just type your choice or describe what you need!</p>
                </div>
            `;
            chatBox.scrollTop = chatBox.scrollHeight;
        }
    } else {
        chatbotModal.style.display = "none";
        chatbotIcon.style.transform = "rotate(0deg)";
    }
}

function chat(){
    let input = document.getElementById("msg").value.toLowerCase().trim();
    
    if (!input) return;
    
    let reply = "I'm not sure about that. Can you rephrase? Try asking about complaints, emergencies, or safety. 🤔";
    
    const specificRequests = [
        {
            keywords: ["1", "one", "file complaint", "complaint", "register", "how to file"],
            response: `📝 COMPLAINT FILING REQUIREMENTS:

REQUIRED INFORMATION:
✓ Description (Min 10 characters)
✓ Location (Address or map selection)
✓ Category (Theft, Assault, Traffic, Harassment, Fraud, Property, Missing Person, Other)
✓ Priority (High/Medium/Low)

OPTIONAL:
• Evidence image or photo
• Additional details

STEP-BY-STEP:
1. Fill 'Register New Complaint'
2. Enter a detailed description
3. Select a category
4. Choose priority
5. Enter location
6. Upload evidence if available
7. Click 'Submit Complaint'

NOTE: More specific descriptions help police respond faster.`
        },
        {
            keywords: ["2", "two", "emergency", "sos", "urgent", "danger", "911", "help now"],
            response: `🚨 EMERGENCY ASSISTANCE REQUIREMENTS:

WHAT TO DO:
1. Click 'SEND SOS'
2. Ensure location services are enabled
3. Provide a brief description of the threat
4. Stay safe and wait for police response

REQUIREMENTS:
✓ Internet connection
✓ GPS/location enabled
✓ Clear situation details
✓ Valid location information

ALTERNATIVE:
• Call 911 immediately if you cannot use the dashboard.`
        },
        {
            keywords: ["3", "three", "status", "track", "tracking", "complaint status"],
            response: `📊 TRACKING REQUIREMENTS:

HOW TO CHECK STATUS:
1. Open 'All Complaints'
2. Find the complaint by ID or description
3. Review the status field

STATUS TYPES:
• Pending - Waiting for review
• In Progress - Police are handling it
• Resolved - Case closed

TIP: Refresh the complaints list after submitting or when status changes.`
        },
        {
            keywords: ["4", "four", "safety", "safe", "protect", "tips"],
            response: `🛡️ SAFETY REQUESTS & REQUIREMENTS:

FOR REPORTING:
✓ Use accurate location
✓ Provide clear details
✓ Choose correct category
✓ Set proper priority

PERSONAL SAFETY:
• Avoid confrontation
• Observe from a safe distance
• Collect evidence only if safe
• Report suspicious behavior quickly

TIP: Save your complaint details and keep your phone charged.`
        },
        {
            keywords: ["5", "five", "features", "how to use", "use features", "guide"],
            response: `⚙️ FEATURE REQUESTS & USAGE:

WHAT THIS DASHBOARD OFFERS:
• Submit complaints with category and priority
• View all complaints in one place
• Send SOS for emergencies
• Chat with Police Assistant Bot

HOW TO USE:
1. Fill complaint form
2. Set location and category
3. Submit complaint
4. Refresh the complaint list
5. Use the bot for help and safety info
6. Click the SOS button if needed`
        },
        {
            keywords: ["6", "six", "contact", "phone", "number", "call"],
            response: `📞 CONTACT INFORMATION REQUEST:

EMERGENCY:
• Call 911 for immediate danger

NON-EMERGENCY:
• Call 311 for general police inquiries

ADDITIONAL CONTACTS:
• Traffic Police: local station hotline
• Fraud/Financial Crimes: local investigation unit
• Child Safety: child protection bureau

TIP: Use the SOS button for the fastest response when available.`
        }
    ];
    
    for (let item of specificRequests) {
        if (item.keywords.some(keyword => input.includes(keyword))) {
            reply = item.response;
            break;
        }
    }
    
    if (reply === "I'm not sure about that. Can you rephrase? Try asking about complaints, emergencies, or safety. 🤔") {
        const keywords = {
            "help|assist|support|guide": `📋 AVAILABLE HELP TOPICS:

1️⃣ File a Complaint
2️⃣ Emergency Assistance (SOS)
3️⃣ Track Complaint Status
4️⃣ Safety Information
5️⃣ How to Use Features
6️⃣ Contact Information

Type the number or your request to get a specific answer.`,

            "category|type|what is|categories": `📌 COMPLAINT CATEGORIES (8 TYPES):

1. THEFT
2. ASSAULT
3. TRAFFIC VIOLATION
4. HARASSMENT
5. FRAUD
6. PROPERTY DAMAGE
7. MISSING PERSON
8. OTHER`,

            "priority|level|urgent|how to choose": `⚠️ PRIORITY LEVELS:

HIGH: Immediate threat/danger
MEDIUM: Suspicious or non-emergency but serious
LOW: Non-urgent or administrative

Choose a level based on how urgently police must respond.`,

            "location|map|gps|where": `📍 LOCATION REQUIREMENTS:

• Enter exact incident location
• Enable GPS for map selection
• Use street address or landmarks
• Accurate location helps dispatch faster`,

            "file|submit|requirements|information needed": `📋 REQUIRED INFORMATION FOR SUBMITTING:

• Description
• Location
• Category
• Priority

Optional: image evidence, notes, witness info`,

            "thanks|thank you|appreciate": `✨ You're welcome! 😊

If you need anything else, just ask.`,

            "bye|goodbye|exit|quit": `👋 Goodbye! Stay safe and reach out whenever you need help.`
        };
        
        for (let [keyword, response] of Object.entries(keywords)) {
            let keywordList = keyword.split("|");
            if (keywordList.some(key => input.includes(key))) {
                reply = response;
                break;
            }
        }
    }

    // Display messages
    const chatBox = document.getElementById("chat");
    const timestamp = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    
    // Clear welcome message on first real message
    if (chatBox.innerHTML.includes("Ask me anything about complaints")) {
        chatBox.innerHTML = "";
    }
    
    chatBox.innerHTML += `
        <div style="margin-bottom: 12px; padding: 12px; background: white; border-radius: 8px; border-left: 4px solid #667eea; box-shadow: 0 2px 5px rgba(0,0,0,0.08);">
            <strong style="color: #667eea; font-size: 14px;">👤 You • ${timestamp}</strong>
            <p style="margin: 8px 0 0 0; color: #333; font-size: 13px;">${input}</p>
        </div>
        <div style="margin-bottom: 12px; padding: 12px; background: linear-gradient(135deg, #e8f0ff 0%, #f0f8ff 100%); border-radius: 8px; border-left: 4px solid #11998e; box-shadow: 0 2px 5px rgba(0,0,0,0.08);">
            <strong style="color: #11998e; font-size: 14px;">🤖 Police Bot • ${timestamp}</strong>
            <p style="margin: 8px 0 0 0; color: #333; white-space: pre-wrap; font-size: 13px; line-height: 1.5;">${reply}</p>
        </div>
    `;
    
    // Clear input
    document.getElementById("msg").value = "";
    
    // Auto scroll to bottom
    chatBox.scrollTop = chatBox.scrollHeight;
}

let lastSeenComplaintId = null;

function playAlertSound(type) {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        if (type === 'sos') {
            // 3-second siren sound
            oscillator.type = 'square';
            oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
            oscillator.frequency.linearRampToValueAtTime(1200, audioCtx.currentTime + 0.5);
            oscillator.frequency.linearRampToValueAtTime(800, audioCtx.currentTime + 1.0);
            oscillator.frequency.linearRampToValueAtTime(1200, audioCtx.currentTime + 1.5);
            oscillator.frequency.linearRampToValueAtTime(800, audioCtx.currentTime + 2.0);
            oscillator.frequency.linearRampToValueAtTime(1200, audioCtx.currentTime + 2.5);
            oscillator.frequency.linearRampToValueAtTime(800, audioCtx.currentTime + 3.0);
            
            gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 3);
            
            oscillator.start(audioCtx.currentTime);
            oscillator.stop(audioCtx.currentTime + 3);
        } else {
            // 1-second beep for regular complaint
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(600, audioCtx.currentTime);
            
            gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1);
            
            oscillator.start(audioCtx.currentTime);
            oscillator.stop(audioCtx.currentTime + 1);
        }
    } catch (e) {
        console.log("Audio play failed, user interaction might be needed first.", e);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById("complaints")) {
        loadComplaints();
        const user = JSON.parse(localStorage.getItem("user") || "null");
        if (user && user.role === 'police') {
            setInterval(loadComplaints, 3000); // Poll every 3 seconds for fast SOS notification
        }
    }
});
function loadComplaints() {
    const tableBody = document.getElementById("tableData");
    if (!tableBody) return;

    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (!user) return;

    let url = "http://127.0.0.1:5000/complaints";
    if (user.role === 'citizen') {
        url += "?user_id=" + user.id;
    }

    fetch(url)
        .then(res => res.json())
        .then(data => {
            tableBody.innerHTML = "";

            if (!Array.isArray(data) || data.length === 0) {
                let colSpan = user.role === 'police' ? 9 : 7;
                tableBody.innerHTML = `<tr><td colspan="${colSpan}" style="text-align:center; padding: 20px; color: #666;">No complaints found.</td></tr>`;
                updateStats();
                return;
            }

            // Filter complaints by assigned station if police
            let filteredComplaints = data;
            if (user.role === 'police' && user.assignedStation) {
                filteredComplaints = data.filter(complaint => {
                    const station = getStationForLocation(complaint.location || "");
                    return station.name.includes(user.assignedStation) || complaint.station === user.assignedStation;
                });

                if (filteredComplaints.length === 0) {
                    tableBody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding: 20px; color: #666;">No complaints for ${user.assignedStation} station.</td></tr>`;
                    updateStats();
                    return;
                }
            }

            // Check for new complaints to play sound
            if (user.role === 'police') {
                if (lastSeenComplaintId === null) {
                    lastSeenComplaintId = filteredComplaints.length > 0 ? Math.max(...filteredComplaints.map(c => c.id)) : 0;
                } else {
                    const newComplaints = filteredComplaints.filter(c => c.id > lastSeenComplaintId);
                    if (newComplaints.length > 0) {
                        lastSeenComplaintId = Math.max(...filteredComplaints.map(c => c.id));
                        const isSOS = newComplaints.some(c => c.description && c.description.includes("SOS"));
                        if (isSOS) {
                            playAlertSound('sos');
                        } else {
                            playAlertSound('complaint');
                        }
                    }
                }
            }

            filteredComplaints.forEach(c => {
                const priorityClass = `priority-${(c.priority || "Low").toLowerCase()}`;
                let statusRaw = (c.status || "Pending").toLowerCase().replace(/\s+/g, "");
                const statusClass = `status-${statusRaw}`;
                const station = getStationForLocation(c.location || "");

                const row = document.createElement("tr");
                
                let html = `<td>${c.id || "-"}</td>`;
                
                if (user.role === 'police') {
                    html += `<td><strong>${c.user_name || "Unknown"}</strong><br><small>📞 ${c.user_phone || "N/A"}</small></td>`;
                }
                
                let liveLocHtml = "";
                if (user.role === 'police' && c.live_location) {
                    liveLocHtml = `<br><a href="https://maps.google.com/?q=${c.live_location}" target="_blank" style="font-size:12px; color:#e74c3c; text-decoration:none;">📍 Live Location</a>`;
                }

                html += `
                    <td>${c.description || "-"}</td>
                    <td>${c.location || "-"}${liveLocHtml}</td>
                    <td>${c.category || "N/A"}</td>
                    <td class="${priorityClass}">${c.priority || "Low"}</td>
                    <td>${station?.name || "Unknown"}</td>
                    <td><span class="${statusClass}">${c.status || "Pending"}</span></td>
                `;

                if (user.role === 'police') {
                    const isResolved = (c.status || "").toLowerCase() === "resolved";
                    const disabledAttr = isResolved ? "disabled style='opacity: 0.5; cursor: not-allowed; filter: grayscale(100%);'" : "";
                    
                    html += `
                    <td>
                        <button class="action-btn action-btn-start" onclick="updateStatus(${c.id}, 'In Progress')" ${disabledAttr}>Start</button>
                        <button class="action-btn action-btn-resolve" onclick="updateStatus(${c.id}, 'Resolved')" ${disabledAttr}>Resolve</button>
                    </td>`;
                }

                row.innerHTML = html;
                tableBody.appendChild(row);
            });

            updateStats();
        })
        .catch(error => {
            console.error("Error fetching complaints:", error);
            tableBody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding: 20px; color: #c0392b;">Unable to load complaints.</td></tr>`;
        });
}
function updateStatus(id, status) {
    fetch("http://127.0.0.1:5000/update-status", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ id: id, status: status })
    })
    .then(res => res.json())
    .then(response => {
        if (response && response.message) {
            console.log(response.message);
        }
        alert(`Complaint status updated to ${status}`);
        loadComplaints();
    })
    .catch(error => {
        console.error("Error updating status:", error);
        alert("Unable to update complaint status. Please try again.");
    });
}
function logout() {
    localStorage.removeItem("user");
    window.location.href = "index.html";
}

function applyFilters() {
    const searchInput = document.getElementById("searchInput")?.value.toLowerCase() || "";
    const priorityFilter = document.getElementById("priorityFilter")?.value || "";
    const statusFilter = document.getElementById("statusFilter")?.value || "";
    const categoryFilter = document.getElementById("categoryFilter")?.value || "";
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const assignedStation = user?.assignedStation;

    const rows = document.querySelectorAll("#tableData tr");
    let visibleCount = 0;

    rows.forEach(row => {
        const cells = row.querySelectorAll("td");
        if (cells.length < 5) return; // Ignore "no complaints" message

        let offset = user && user.role === 'police' ? 1 : 0;

        const id = cells[0]?.textContent || "";
        const description = cells[1 + offset]?.textContent || "";
        const location = cells[2 + offset]?.textContent || "";
        const category = cells[3 + offset]?.textContent || "";
        const priority = cells[4 + offset]?.textContent || "";
        const stationCell = cells[5 + offset]?.textContent || "";
        const statusCell = cells[6 + offset]?.textContent || "";

        let match = true;
        
        // Always filter by assigned station if police
        if (user && user.role === 'police' && assignedStation && !stationCell.includes(assignedStation)) {
            match = false;
        }
        
        if (searchInput && !id.toLowerCase().includes(searchInput) && !description.toLowerCase().includes(searchInput) && !location.toLowerCase().includes(searchInput)) {
            match = false;
        }
        if (priorityFilter && !priority.includes(priorityFilter)) {
            match = false;
        }
        if (statusFilter && !statusCell.includes(statusFilter)) {
            match = false;
        }
        if (categoryFilter && !category.includes(categoryFilter)) {
            match = false;
        }

        row.style.display = match ? "table-row" : "none";
        if (match) visibleCount++;
    });

    updateStats();
}

function clearFilters() {
    document.getElementById("searchInput").value = "";
    document.getElementById("priorityFilter").value = "";
    document.getElementById("statusFilter").value = "";
    document.getElementById("categoryFilter").value = "";
    loadComplaints(); // Reload with station-specific filtering
}

function updateStats() {
    const rows = document.querySelectorAll("#tableData tr");
    let total = 0, pending = 0, inProgress = 0, resolved = 0;

    rows.forEach(row => {
        // Only count visible rows
        if (row.style.display !== "none") {
            const cells = row.querySelectorAll("td");
            if (cells.length < 5) return; // Ignore "no complaints" message
            
            total++;
            const user = JSON.parse(localStorage.getItem("user") || "null");
            let offset = user && user.role === 'police' ? 1 : 0;
            
            const statusCell = cells[6 + offset]?.textContent || "";
            if (statusCell.includes("Pending")) pending++;
            else if (statusCell.includes("In Progress")) inProgress++;
            else if (statusCell.includes("Resolved")) resolved++;
        }
    });

    if (document.getElementById("totalComplaints")) document.getElementById("totalComplaints").textContent = total;
    if (document.getElementById("pendingComplaints")) document.getElementById("pendingComplaints").textContent = pending;
    if (document.getElementById("inProgressComplaints")) document.getElementById("inProgressComplaints").textContent = inProgress;
    if (document.getElementById("resolvedComplaints")) document.getElementById("resolvedComplaints").textContent = resolved;
}

// ============== POLICE STATION VERIFICATION ==============

// Police Station Codes (Map station names to their codes)
const stationCodes = {
    "Whitefield": "WHITEFIELD2026",
    "Marathahalli": "MARATHAHALLI2026",
    "Indiranagar": "INDIRANAGAR2026",
    "Koramangala": "KORAMANGALA2026",
    "Jayanagar": "JAYANAGAR2026",
    "Yelahanka": "YELAHANKA2026"
};

// Initialize Police Login Flow - Called on page load
function initializePoliceLoginFlow() {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    
    // Check if user is logged in and is a police officer
    if (!user || user.role !== "police") {
        window.location.href = "index.html";
        return;
    }
    
    // Show the station selection modal
    const modal = document.getElementById("stationModal");
    if (modal) {
        modal.style.display = "block";
    }
    
    // Load dashboard but keep it hidden until verification
    loadComplaints();
}

// Display assigned station in header
function displayAssignedStationInHeader() {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const stationDisplay = document.getElementById("stationDisplay");
    if (stationDisplay && user?.assignedStation) {
        stationDisplay.textContent = `Station: ${user.assignedStation} Police Station`;
    }
}

// Verify Station Code and Show Dashboard
function verifyStationAndAccess() {
    const stationSelect = document.getElementById("stationSelect");
    const stationCode = document.getElementById("stationCode");
    
    const selectedStation = stationSelect.value;
    const enteredCode = stationCode.value;
    
    // Validation
    if (!selectedStation) {
        alert("❌ Please select a police station");
        return;
    }
    
    if (!enteredCode) {
        alert("❌ Please enter the station code");
        return;
    }
    
    // Verify the station code
    if (stationCodes[selectedStation] !== enteredCode) {
        alert("❌ Invalid station code. Please try again.");
        stationCode.value = "";
        return;
    }
    
    // Save selected station to localStorage
    const user = JSON.parse(localStorage.getItem("user") || "null");
    user.assignedStation = selectedStation;
    localStorage.setItem("user", JSON.stringify(user));
    
    // Hide modal and show dashboard
    const modal = document.getElementById("stationModal");
    const dashboard = document.getElementById("mainDashboard");
    
    if (modal) {
        modal.style.display = "none";
    }
    
    if (dashboard) {
        dashboard.classList.add("active");
    }
    
    // Display station in header and load station-specific complaints
    displayAssignedStationInHeader();
    loadComplaints();
    
    alert(`✅ Welcome to ${selectedStation} Police Station!`);
}

// Logout from Station Selection
function logoutFromStation() {
    if (confirm("Are you sure you want to logout?")) {
        localStorage.removeItem("user");
        window.location.href = "index.html";
    }
}
