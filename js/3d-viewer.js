/* global THREE */
// ============ عارض المنتجات ثلاثية الأبعاد (نسخة احترافية) ============
(function() {
    const container = document.getElementById('hero-3d') || document.getElementById('product-3d');
    const loaderEl = document.getElementById('3d-loader'); // استهداف عنصر التحميل من HTML
    
    if (!container || typeof THREE === 'undefined') return;

    // رابط النموذج (يفضل لاحقاً استخدام نموذج GLTF لملابس حقيقية مثل تيشيرت أو حذاء)
    const MODEL_URL = 'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Models@master/2.0/CesiumMan/glTF-Binary/CesiumMan.glb';

    // ---- المشهد ----
    const scene = new THREE.Scene();
    // إعطاء المشهد لون خلفية شفاف ليتماشى مع CSS الخاص بالموقع
    scene.background = null; 

    // ---- الكاميرا ----
    const camera = new THREE.PerspectiveCamera(
        45,
        container.clientWidth / container.clientHeight,
        0.1,
        1000
    );
    camera.position.set(0, 1.0, 3.5); // زاوية تصوير أكثر انخفاضاً وواقعية

    // ---- المُصيّر (Renderer) - إعدادات احترافية ----
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // تحسين الأداء على شاشات الريتينا
    
    // تفعيل التظليل السينمائي والألوان الواقعية (أهم خطوة للواقعية)
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1; // زيادة السطوع بشكل مدروس
    
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap; // ظلال ناعمة جداً
    container.appendChild(renderer.domElement);

    // ---- الإضاءة السينمائية (Studio Lighting) ----
    scene.add(new THREE.AmbientLight(0xffffff, 0.4)); // تقليل الإضاءة العامة لزيادة التباين

    // 1. الضوء الرئيسي (Key Light) - دافئ قليلاً لمحاكاة ضوء الشمس أو إضاءة الاستوديو الرئيسية
    const keyLight = new THREE.DirectionalLight(0xfff0dd, 1.5);
    keyLight.position.set(5, 8, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048); // دقة ظلال عالية
    keyLight.shadow.bias = -0.0001; // منع التشوهات (Shadow Acne)
    scene.add(keyLight);

    // 2. ضوء الملء (Fill Light) - بارد لملء مناطق الظل بدون القضاء عليها
    const fillLight = new THREE.DirectionalLight(0xddeeff, 0.6);
    fillLight.position.set(-5, 3, 4);
    scene.add(fillLight);

    // 3. الضوء الخلفي/التحديدي (Rim Light) - لون ذهبي متوافق مع هوية الموقع لفصل العنصر عن الخلفية
    const rimLight = new THREE.DirectionalLight(0xc9a961, 1.2);
    rimLight.position.set(0, 5, -6);
    scene.add(rimLight);

    // ---- الأرضية الشفافة لالتقاط الظل ----
    const groundGeometry = new THREE.PlaneGeometry(15, 15);
    const groundMaterial = new THREE.ShadowMaterial({ opacity: 0.12 }); // ظل خفيف وأنيق
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    scene.add(ground);

    // ---- أداة التحكم (OrbitControls) ----
    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05; // نعومة أكثر في الحركة
    controls.minDistance = 1.5;
    controls.maxDistance = 5;
    // منع الكاميرا من النزول تحت الأرض
    controls.maxPolarAngle = Math.PI / 2 - 0.05; 
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.2;
    controls.enablePan = false;

    // ---- تحميل النموذج ----
    const loader = new THREE.GLTFLoader();

    loader.load(
        MODEL_URL,
        (gltf) => {
            const model = gltf.scene;

            // تمركز وتكييف الحجم برمجياً أياً كان حجم النموذج الأصلي
            const box = new THREE.Box3().setFromObject(model);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z);
            const scale = 2.0 / maxDim; // ضبط الحجم ليتناسب مع الكاميرا

            model.position.sub(center); // التمركز
            model.scale.set(scale, scale, scale);
            model.position.y -= 0.1; // تعديل الارتفاع عن الأرض

            // تحسين خامات (Materials) النموذج
            model.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                    // زيادة جودة تفاعل الخامات مع الضوء
                    if (child.material) {
                        child.material.needsUpdate = true;
                        // إذا كان القماش باهتاً يمكنك تفعيل:
                        // child.material.roughness = 0.8;
                    }
                }
            });

            scene.add(model);

            // إخفاء مؤشر التحميل الخاص بـ HTML بإضافة كلاس hidden
            if (loaderEl) {
                loaderEl.style.opacity = '0';
                setTimeout(() => loaderEl.classList.add('hidden'), 300);
            }
        },
        (xhr) => {
            // تحديث نسبة التحميل المئوية
            if (loaderEl && xhr.total > 0) {
                const percent = Math.round((xhr.loaded / xhr.total) * 100);
                loaderEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin" style="margin-left:8px;"></i> جاري التحميل... ${percent}%`;
            }
        },
        (error) => {
            console.error('خطأ في تحميل النموذج:', error);
            if (loaderEl) {
                loaderEl.innerHTML = '<span class="text-danger">تعذّر تحميل العرض 3D. تحقق من اتصالك.</span>';
            }
        }
    );

    // ---- حلقة الرسم (Animation Loop) ----
    function animate() {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
    }
    animate();

    // ---- التجاوب مع تغيير حجم النافذة ----
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            if (container.clientWidth === 0) return;
            camera.aspect = container.clientWidth / container.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(container.clientWidth, container.clientHeight);
        }, 150);
    });

    // ---- إيقاف الدوران عند تفاعل المستخدم (الماوس واللمس) ----
    const stopRotation = () => { controls.autoRotate = false; };
    const startRotation = () => { setTimeout(() => { controls.autoRotate = true; }, 3000); }; // العودة للدوران بعد 3 ثوانٍ

    renderer.domElement.addEventListener('mousedown', stopRotation);
    renderer.domElement.addEventListener('touchstart', stopRotation, { passive: true });
    
    renderer.domElement.addEventListener('mouseup', startRotation);
    renderer.domElement.addEventListener('touchend', startRotation, { passive: true });
})();