document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const navHome = document.getElementById('nav-home');
    const navSubmit = document.getElementById('nav-submit');
    const viewHome = document.getElementById('view-home');
    const viewSubmit = document.getElementById('view-submit');
    
    const complaintForm = document.getElementById('complaint-form');
    const complaintsContainer = document.getElementById('complaints-container');
    const emptyState = document.getElementById('empty-state');
    const btnEmptySubmit = document.getElementById('btn-empty-submit');
    const successMessage = document.getElementById('success-message');

    // Navigation Logic
    function switchView(view) {
        if (view === 'home') {
            viewHome.classList.add('active-view');
            viewHome.classList.remove('hidden');
            viewSubmit.classList.remove('active-view');
            viewSubmit.classList.add('hidden');
            
            navHome.classList.add('active');
            navSubmit.classList.remove('active');
            
            renderComplaints();
        } else if (view === 'submit') {
            viewSubmit.classList.add('active-view');
            viewSubmit.classList.remove('hidden');
            viewHome.classList.remove('active-view');
            viewHome.classList.add('hidden');
            
            navSubmit.classList.add('active');
            navHome.classList.remove('active');
            
            successMessage.classList.add('hidden'); // Hide success message on new entry
        }
    }

    navHome.addEventListener('click', (e) => {
        e.preventDefault();
        switchView('home');
    });

    navSubmit.addEventListener('click', (e) => {
        e.preventDefault();
        switchView('submit');
    });

    btnEmptySubmit.addEventListener('click', () => {
        switchView('submit');
    });

    // Local Storage Logic
    function getComplaints() {
        const complaints = localStorage.getItem('complaints');
        return complaints ? JSON.parse(complaints) : [];
    }

    function saveComplaint(complaint) {
        const complaints = getComplaints();
        complaints.unshift(complaint); // Add to beginning
        localStorage.setItem('complaints', JSON.stringify(complaints));
    }

    // Form Handling
    const step1 = document.getElementById('step-1');
    const step2 = document.getElementById('step-2');
    const btnGenerateQuestion = document.getElementById('btn-generate-question');
    const btnBack = document.getElementById('btn-back');
    const aiQuestionLabel = document.getElementById('aiQuestionLabel');
    const aiAnswer = document.getElementById('aiAnswer');
    
    let generatedQuestion = '';

    btnGenerateQuestion.addEventListener('click', async () => {
        const name = document.getElementById('name').value.trim();
        const city = document.getElementById('city').value.trim();
        const complaintText = document.getElementById('complaint').value.trim();
        const apiKey = document.getElementById('apiKey').value.trim();
        
        if (!name || !city || !complaintText || !apiKey) {
            alert('Please fill in all fields including the API Key.');
            return;
        }

        btnGenerateQuestion.textContent = 'Generating...';
        btnGenerateQuestion.disabled = true;

        try {
            // Updated to the correct stable model name
            const model = "gemini-1.5-flash";
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
            
            // Refined prompt for better follow-up questions
            const prompt = `You are a professional customer support assistant. 
            A user has submitted the following complaint: "${complaintText}"
            
            Generate exactly ONE short, specific, and empathetic follow-up question that would help the authorities resolve this issue more effectively. 
            Do not include any introductory text or closing remarks. Just the question.`;
            
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: prompt }]
                    }],
                    generationConfig: {
                        temperature: 0.7,
                        topK: 40,
                        topP: 0.95,
                        maxOutputTokens: 100,
                    }
                })
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error?.message || 'Failed to generate question. Please check your API key.');
            }
            
            const data = await response.json();
            
            if (!data.candidates || data.candidates.length === 0) {
                throw new Error('No question generated. Please try again.');
            }

            generatedQuestion = data.candidates[0].content.parts[0].text.trim();
            
            // Show step 2
            step1.classList.add('hidden');
            step2.classList.remove('hidden');
            aiQuestionLabel.textContent = generatedQuestion;
            
        } catch (error) {
            alert(error.message);
        } finally {
            btnGenerateQuestion.textContent = 'Next Step: Get Follow-up Question';
            btnGenerateQuestion.disabled = false;
        }
    });

    btnBack.addEventListener('click', () => {
        step2.classList.add('hidden');
        step1.classList.remove('hidden');
    });

    complaintForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const name = document.getElementById('name').value.trim();
        const city = document.getElementById('city').value.trim();
        const complaintText = document.getElementById('complaint').value.trim();
        const answerText = document.getElementById('aiAnswer').value.trim();
        
        if (!name || !city || !complaintText) return;
        
        const newComplaint = {
            id: Date.now().toString(),
            name,
            city,
            text: complaintText,
            aiQuestion: generatedQuestion,
            aiAnswer: answerText,
            date: new Date().toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'short', 
                day: 'numeric' 
            })
        };
        
        saveComplaint(newComplaint);
        
        // Reset form and show success
        complaintForm.reset();
        step2.classList.add('hidden');
        step1.classList.remove('hidden');
        successMessage.classList.remove('hidden');
        
        // Optionally redirect to home after 2 seconds
        setTimeout(() => {
            switchView('home');
        }, 2000);
    });

    // Render Logic
    function renderComplaints() {
        const complaints = getComplaints();
        
        if (complaints.length === 0) {
            complaintsContainer.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }
        
        emptyState.classList.add('hidden');
        
        complaintsContainer.innerHTML = complaints.map(c => `
            <div class="complaint-card">
                <div class="card-header">
                    <span class="card-name">${escapeHTML(c.name)}</span>
                    <span class="card-city">${escapeHTML(c.city)}</span>
                </div>
                <div class="card-body">
                    <p><strong>Complaint:</strong> ${escapeHTML(c.text)}</p>
                    ${c.aiQuestion ? `<div class="ai-qa">
                        <p class="ai-question"><strong>AI Follow-up:</strong> ${escapeHTML(c.aiQuestion)}</p>
                        <p class="ai-answer"><strong>Answer:</strong> ${escapeHTML(c.aiAnswer || 'No answer provided')}</p>
                    </div>` : ''}
                </div>
                <div class="card-date">${c.date}</div>
            </div>
        `).join('');
    }

    // Helper to prevent XSS
    function escapeHTML(str) {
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

    // Initial Render
    renderComplaints();
});
