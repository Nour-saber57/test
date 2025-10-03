document.addEventListener('DOMContentLoaded', () => {
    // إنشاء خلفية النجوم المتحركة
    createStarfield();
    
    // تأثير التمرير للهيدر
    window.addEventListener('scroll', () => {
        const header = document.querySelector('header');
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
    
    // Tab switching
    const tabs = document.querySelectorAll('.tab');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            tab.classList.add('active');
            document.querySelector(`.tab-content[data-tab="${tab.dataset.tab}"]`).classList.add('active');
        });
    });

    // ******************************************************
    // التعديل الأول: ربط الفورم بخدمة Gemini API
    // ******************************************************
    document.getElementById('planetForm').addEventListener('submit', async (e) => { // NOTE: جعل الدالة async
        e.preventDefault();
        
        const mass = parseFloat(document.getElementById('mass').value);
        const radius = parseFloat(document.getElementById('radius').value);
        const period = parseFloat(document.getElementById('period').value);
        const temp = parseFloat(document.getElementById('temp').value);

        const resultCard = document.getElementById('result');
        // عرض رسالة التحميل
        resultCard.innerHTML = `<p class="loading-message" style="text-align: center; padding: 20px;">... تحليل البيانات الفلكية بواسطة Gemini ...</p>`;

        // بناء الـ Prompt
        const prompt = `Classify this celestial body based on these parameters as either 'EXOPLANET' or 'NOT_EXOPLANET'. Provide a JSON response with only two keys: 'classification' (EXOPLANET or NOT_EXOPLANET) and 'confidence' (a number from 0 to 100). Parameters: Mass=${mass} Earth masses, Radius=${radius} km, Orbital Period=${period} days, Temperature=${temp} Kelvin.`;

        try {
            // الاتصال بالباك إند الآمن
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: prompt }), // إرسال النص فقط
            });

            if (!response.ok) throw new Error('فشل في الاتصال بخادم الباك إند.');

            const data = await response.json();
            
            // تحليل رد Gemini للـ JSON
            const jsonMatch = data.text.match(/\{[\s\S]*\}/);
            let classificationData;
            
            if (jsonMatch) {
                classificationData = JSON.parse(jsonMatch[0]);
            } else {
                // خطة احتياطية لو الرد مش JSON
                classificationData = {
                    classification: data.text.includes('EXOPLANET') ? 'EXOPLANET' : 'NOT_EXOPLANET',
                    confidence: data.text.includes('EXOPLANET') ? 90 : 50
                };
            }

            const isExo = classificationData.classification === 'EXOPLANET';
            const confidence = classificationData.confidence || 75; // قيمة افتراضية
            
            displayResult(isExo, confidence, { mass, radius, period, temp });

        } catch (error) {
            console.error('Gemini API call failed:', error);
            // عرض رسالة خطأ واضحة
            displayResult(false, 0, { mass, radius, period, temp, error: 'API Error' }); 
        }
    });
    // ******************************************************
    // نهاية التعديل الأول
    // ******************************************************

    // Drag and drop functionality
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('image');
    
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });
    
    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, highlight, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, unhighlight, false);
    });
    
    function highlight() {
        dropZone.classList.add('active');
    }
    
    function unhighlight() {
        dropZone.classList.remove('active');
    }
    
    dropZone.addEventListener('drop', handleDrop, false);
    dropZone.addEventListener('click', () => {
        fileInput.click();
    });
    
    fileInput.addEventListener('change', handleFileSelect);
    
    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    }
    
    function handleFileSelect(e) {
        const files = e.target.files;
        handleFiles(files);
    }
    
    // ******************************************************
    // التعديل الثاني: استخدام Base64 وإرسال الصورة لـ Gemini
    // ******************************************************
    function handleFiles(files) {
        if (files.length > 0) {
            const file = files[0];
            if (file.type.match('image.*')) {
                
                const resultCard = document.getElementById('result');
                resultCard.innerHTML = `<p class="loading-message" style="text-align: center; padding: 20px;">... تحليل الصورة بواسطة Gemini ...</p>`;

                const reader = new FileReader();
                reader.onload = async (e) => {
                    const base64Image = e.target.result.split(',')[1]; // استخراج كود Base64
                    
                    const prompt = `Analyze this image of a potential celestial body. Is it likely an 'EXOPLANET' or 'NOT_EXOPLANET'? Provide a JSON response with only two keys: 'classification' and 'confidence'.`;

                    try {
                        // إرسال الـ Base64 مع الـ Prompt للباك إند
                        const response = await fetch('/api/generate', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ prompt: prompt, image: base64Image }), 
                        });

                        if (!response.ok) throw new Error('فشل في الاتصال بخادم الباك إند.');

                        const data = await response.json();
                        
                        // تحليل رد Gemini
                        const jsonMatch = data.text.match(/\{[\s\S]*\}/);
                        let classificationData;
                        
                        if (jsonMatch) {
                            classificationData = JSON.parse(jsonMatch[0]);
                        } else {
                            classificationData = {
                                classification: data.text.includes('EXOPLANET') ? 'EXOPLANET' : 'NOT_EXOPLANET',
                                confidence: data.text.includes('EXOPLANET') ? 85 : 45
                            };
                        }

                        const isExo = classificationData.classification === 'EXOPLANET';
                        const confidence = classificationData.confidence || 80;
                        
                        displayResult(isExo, confidence, { image: file.name });
                        
                    } catch (error) {
                        console.error('Image Analysis Failed:', error);
                        displayResult(false, 0, { image: file.name, error: 'API Error' });
                    }
                };
                
                reader.readAsDataURL(file); // بدأ قراءة الملف

            } else {
                alert('Please upload an image file (JPG, PNG, GIF)');
            }
        }
    }
    // ******************************************************
    // نهاية التعديل الثاني
    // ******************************************************
    
    // Display result function (تم تعديلها قليلاً لإظهار أخطاء الـ API بوضوح)
    function displayResult(isExo, confidence, data) {
        const resultCard = document.getElementById('result');

        // ********** إضافة منطق عرض الأخطاء **********
        if (data.error) {
            resultCard.className = 'result-card error';
            resultCard.innerHTML = `
                <span class="icon">⚠️</span>
                <h3>فشل التحليل (API Error)</h3>
                <p>حدث خطأ أثناء الاتصال بخدمة Gemini. تأكد أن الباك إند يعمل بشكل سليم.</p>
            `;
            resultCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        // *******************************************
        
        resultCard.className = 'result-card' + (isExo ? ' success' : ' error');
        
        let detailsHtml = '';
        if (data.image) {
            detailsHtml = `<p class="file-name">File: ${data.image}</p>`;
        } else {
            detailsHtml = `
                <div class="data-details">
                    <p>Mass: ${data.mass} Earth masses</p>
                    <p>Radius: ${data.radius} km</p>
                    <p>Orbital Period: ${data.period} days</p>
                    <p>Temperature: ${data.temp} K</p>
                </div>
            `;
        }
        
        resultCard.innerHTML = `
            <span class="icon">${isExo ? '✅' : '❌'}</span>
            <h3>${isExo ? 'Exoplanet Detected!' : 'Not an Exoplanet'}</h3>
            <p>${isExo ? 'This celestial body shows characteristics of an exoplanet.' : 'This celestial body resembles a solar system planet.'}</p>
            ${detailsHtml}
            <div class="confidence">
                <p>Confidence: ${confidence}%</p>
                <div class="confidence-bar">
                    <div class="fill" style="width: ${confidence}%"></div>
                </div>
            </div>
        `;
        
        // Scroll to result
        resultCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // (باقي وظائف الـ Canvas والـ Starfield لم يتم تعديلها)
    
    // Canvas animation for hero planet
    const canvas = document.getElementById('planetCanvas');
    const ctx = canvas.getContext('2d');
    let time = 0;

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Stars in canvas (50 particles)
        for (let i = 0; i < 50; i++) {
            ctx.beginPath();
            const x = Math.random() * canvas.width;
            const y = Math.random() * canvas.height;
            const radius = Math.random() * 1.5;
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + Math.sin(time * 0.02 + i) * 0.4})`;
            ctx.fill();
        }

        // Nebulas
        const nebulas = [
            { x: canvas.width * 0.2, y: canvas.height * 0.3, radius: 100, color: 'rgba(138, 43, 226, 0.15)' },
            { x: canvas.width * 0.7, y: canvas.height * 0.6, radius: 80, color: 'rgba(25, 25, 112, 0.2)' },
            { x: canvas.width * 0.5, y: canvas.height * 0.5, radius: 60, color: 'rgba(0, 191, 255, 0.1)' }
        ];

        nebulas.forEach((nebula, i) => {
            ctx.beginPath();
            ctx.arc(nebula.x, nebula.y, nebula.radius * (0.95 + 0.05 * Math.sin(time * 0.02 + i)), 0, Math.PI * 2);
            ctx.fillStyle = nebula.color;
            ctx.fill();
        });

        // Central planet
        const planetGradient = ctx.createRadialGradient(200, 200, 50, 200, 200, 150);
        planetGradient.addColorStop(0, '#4ECDC4');
        planetGradient.addColorStop(0.5, '#2D7A8E');
        planetGradient.addColorStop(1, '#0A1F2A');
        ctx.beginPath();
        ctx.arc(200, 200, 150, 0, Math.PI * 2);
        ctx.fillStyle = planetGradient;
        ctx.fill();

        // Planet details (craters, etc.)
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const distance = 50 + Math.random() * 80;
            const x = 200 + Math.cos(angle) * distance;
            const y = 200 + Math.sin(angle) * distance;
            const radius = 5 + Math.random() * 15;
            
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(10, 31, 42, ${0.5 + Math.random() * 0.3})`;
            ctx.fill();
        }

        // Glow rings
        const rings = [170, 185, 200];
        rings.forEach((r, i) => {
            ctx.beginPath();
            ctx.arc(200, 200, r, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(6, 182, 212, ${0.3 - i * 0.1})`;
            ctx.lineWidth = 2;
            ctx.stroke();
        });

        // Orbiting planets
        const planets = [
            { color: '#FF6B6B', radius: 30, orbit: 400, speed: 0.0003 },
            { color: '#4ECDC4', radius: 25, orbit: 300, speed: 0.0005 },
            { color: '#95E1D3', radius: 20, orbit: 250, speed: 0.0007 }
        ];

        planets.forEach(planet => {
            const x = 200 + Math.cos(time * planet.speed) * planet.orbit;
            const y = 200 + Math.sin(time * planet.speed) * planet.orbit;
            
            // Planet glow
            const glowGradient = ctx.createRadialGradient(x, y, 0, x, y, planet.radius * 1.5);
            glowGradient.addColorStop(0, planet.color);
            glowGradient.addColorStop(1, 'transparent');
            
            ctx.beginPath();
            ctx.arc(x, y, planet.radius * 1.5, 0, Math.PI * 2);
            ctx.fillStyle = glowGradient;
            ctx.fill();
            
            // Planet body
            ctx.beginPath();
            ctx.arc(x, y, planet.radius, 0, Math.PI * 2);
            ctx.fillStyle = planet.color;
            ctx.fill();
            
            // Planet details
            ctx.beginPath();
            ctx.arc(x - planet.radius/3, y - planet.radius/3, planet.radius/4, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, 0.3)`;
            ctx.fill();
        });

        time += 0.05;
        requestAnimationFrame(draw);
    }

    draw();
    
    // Create starfield background
    function createStarfield() {
        const starfield = document.getElementById('starfield');
        const starCount = 200;
        
        for (let i = 0; i < starCount; i++) {
            const star = document.createElement('div');
            star.className = 'star';
            
            // Random position
            const x = Math.random() * 100;
            const y = Math.random() * 100;
            
            // Random size and opacity
            const size = Math.random() * 3;
            const opacity = 0.1 + Math.random() * 0.9;
            
            // Random animation delay and duration
            const delay = Math.random() * 5;
            const duration = 3 + Math.random() * 7;
            
            star.style.cssText = `
                position: absolute;
                left: ${x}%;
                top: ${y}%;
                width: ${size}px;
                height: ${size}px;
                background: white;
                border-radius: 50%;
                opacity: ${opacity};
                animation: twinkle ${duration}s infinite ${delay}s;
            `;
            
            starfield.appendChild(star);
        }
    }
    
    // Smooth scrolling for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
    
    // Get Started button scroll to classify section
    document.querySelector('.get-started').addEventListener('click', () => {
        document.getElementById('classify').scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    });
});