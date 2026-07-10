// Scroll-triggered reveal: fades/slides ".reveal" elements in as they enter the viewport
if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));
} else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
}

// Inline status banner (replaces blocking alert() popups)
function getStatusEl() {
    let el = document.getElementById('formStatus');
    if (!el) {
        el = document.createElement('div');
        el.id = 'formStatus';
        el.setAttribute('role', 'status');
        el.className = 'hidden';
        document.getElementById('kasiAutomationForm').insertAdjacentElement('afterend', el);
    }
    return el;
}

function showStatus(html, variant) {
    const el = getStatusEl();
    const palette = variant === 'success'
        ? 'bg-blue-50 text-blue-700 border border-blue-200'
        : 'bg-amber-50 text-amber-700 border border-amber-200';
    el.className = 'mt-4 text-sm font-semibold rounded-xl px-4 py-3 text-center space-y-2 ' + palette;
    el.innerHTML = html;
}

document.getElementById('kasiAutomationForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const submitBtn = document.getElementById('submitBtn');
    submitBtn.disabled = true;
    submitBtn.classList.add('opacity-60', 'cursor-not-allowed');
    submitBtn.innerText = "Processing System Routing...";

    // Extract DOM values
    const rawName = document.getElementById('formName').value.trim();
    const rawPhone = document.getElementById('formPhone').value.trim();
    const rawLocation = document.getElementById('formLocation').value.trim();
    const rawIncident = document.getElementById('formIncident').value;
    const rawDetails = document.getElementById('formDetails').value.trim();

    // South African Mobile Number Optimization Fix
    // Converts 0821234567 or 27821234567 to standard E.164: +27821234567
    let cleanPhone = rawPhone.replace(/\s+/g, ''); // strip spaces
    if (cleanPhone.startsWith('0')) {
        cleanPhone = '+27' + cleanPhone.substring(1);
    } else if (cleanPhone.startsWith('27') && !cleanPhone.startsWith('+')) {
        cleanPhone = '+' + cleanPhone;
    } else if (!cleanPhone.startsWith('+')) {
        cleanPhone = '+27' + cleanPhone;
    }

    // Build JSON Payload Structure
    const leadPayload = {
        meta: {
            source: "Webflow_SEO_Silo_Page",
            timestamp: new Date().toISOString(),
            country_code: "ZA"
        },
        lead_data: {
            name: rawName,
            whatsapp_formatted_number: cleanPhone,
            suburb: rawLocation,
            incident_type: rawIncident,
            customer_description: rawDetails
        }
    };

    const targetWebhookUrl = "https://n8n-production-3c62.up.railway.app/webhook/lead-intake";

    // WhatsApp fallback so a real inquiry still reaches the business even if the
    // automated webhook above is unreachable (e.g. before it's wired up in production)
    const businessWhatsAppNumber = "27115550123";
    const waMessage = `Emergency plumbing request via website:\nName: ${rawName}\nPhone: ${cleanPhone}\nSuburb: ${rawLocation}\nIssue: ${rawIncident}\nDetails: ${rawDetails}`;
    const waUrl = `https://wa.me/${businessWhatsAppNumber}?text=${encodeURIComponent(waMessage)}`;

    try {
        const response = await fetch(targetWebhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(leadPayload)
        });

        if (response.ok) {
            showStatus(
                '&#9989; Request logged in our dispatch system. Tap below to open WhatsApp and confirm with Jabu directly &mdash; he\'ll reply right away.<br>' +
                `<a href="${waUrl}" target="_blank" rel="noopener" class="inline-block mt-1 bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-lg transition">Confirm via WhatsApp</a>`,
                'success'
            );
            document.getElementById('kasiAutomationForm').reset();
        } else {
            throw new Error("Server transmission error.");
        }
    } catch (error) {
        console.error("Pipeline failure:", error);
        showStatus(
            '&#9888;&#65039; Our booking system didn\'t respond. Tap below to send your request straight to us on WhatsApp, or call 011 555 0123.<br>' +
            `<a href="${waUrl}" target="_blank" rel="noopener" class="inline-block mt-1 bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-lg transition">Send via WhatsApp</a>`,
            'error'
        );
    } finally {
        submitBtn.disabled = false;
        submitBtn.classList.remove('opacity-60', 'cursor-not-allowed');
        submitBtn.innerText = "Initiate AI WhatsApp Dispatch";
    }
});
