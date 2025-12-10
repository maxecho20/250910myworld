// Minecraft网页版游戏主文件
class MinecraftGame {
    constructor() {
        // 基础变量
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.world = null;

        // 控制相关
        this.controls = {
            forward: false,
            backward: false,
            left: false,
            right: false,
            jump: false
        };

        // 鼠标控制
        this.mouseX = 0;
        this.mouseY = 0;
        this.targetMouseX = 0; // 添加目标鼠标位置用于平滑
        this.targetMouseY = 0;
        this.isPointerLocked = false;

        // 方块系统
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.selectedBlockType = 'grass';
        this.blockTypes = {
            grass: '草地',
            stone: '石头',
            wood: '木头',
            leaves: '树叶',
            bread: '面包',
            apple: '苹果'
        };

        // 物理系统
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.onGround = false;
        this.gravity = -20;
        this.jumpForce = 8;
        this.playerHeight = 1.8;
        this.playerRadius = 0.3;

        // 生存系统
        this.health = 100;
        this.maxHealth = 100;
        this.hunger = 100;
        this.maxHunger = 100;
        this.hungerDecayRate = 0.1; // 每秒下降的饱食度

        // 游戏状态
        this.isPaused = false;
        this.gameTime = 0; // 游戏时间（分钟）
        this.dayDuration = 20; // 一天20分钟

        // 粒子系统
        this.particles = [];

        // 注释掉怪物系统 - 已禁用
        // this.monsters = [];

        // 物品和合成系统
        this.inventory = new Array(36).fill(null); // 36格物品栏
        this.craftingGrid = new Array(9).fill(null); // 3x3合成格
        this.craftingResult = null;
        this.selectedTool = null;
        this.isDragging = false;
        this.dragItem = null;

        // 初始化玩家物品栏，给每种方块99个
        this.initializeInventory();

        // 工具系统
        this.tools = {
            'wood_pickaxe': { breakSpeed: 2, durability: 30 },
            'stone_pickaxe': { breakSpeed: 3, durability: 50 },
            'wood_axe': { breakSpeed: 2, durability: 30 },
            'stick': { breakSpeed: 1, durability: 10 }
        };

        // 世界管理
        this.saveSlots = [];
        this.currentSave = null;

        // 性能优化
        this.visibleBlocks = new Set();
        this.renderDistance = 50;
        this.lastCameraPosition = new THREE.Vector3();

        // 性能监控
        this.frameCount = 0;
        this.lastTime = performance.now();

        // 玩家位置和旋转 - 从地面上开始
        this.playerPosition = new THREE.Vector3(20, 20, 20); // 调整到40x40地图中心，较高的位置，让玩家掉落到地面
        this.playerRotation = new THREE.Euler(0, 0, 0);

        // 玩家模型相关
        this.playerModel = null;
        this.cameraOffset = new THREE.Vector3(0, 3, 8); // 增加摄像头距离和高度，更好看到角色
        this.isThirdPerson = true; // 默认第三人称视角

        // 移动速度 - 升级后更快
        this.moveSpeed = 8; // 提升基础移动速度
        this.sprintSpeed = 20; // 冲刺速度（更明显的差距）
        this.isSprinting = false; // 是否正在冲刺
        this.mouseSensitivity = 0.002; // 鼠标灵敏度

        // 场景系统
        this.currentBiome = 'forest'; // 当前场景类型: forest, desert, beach, sakura
        this.biomeNames = {
            'forest': '🌲 森林',
            'desert': '🏜️ 沙漠',
            'beach': '🏖️ 沙滩',
            'sakura': '🌸 樱花街道'
        };

        this.init();
    }

    init() {
        try {
            console.log('🎮 开始初始化游戏...');
            this.createScene();
            console.log('✅ 场景创建完成');

            this.createRenderer();
            console.log('✅ 渲染器创建完成');

            this.createCamera();
            console.log('✅ 摄像头创建完成');

            this.createSkybox();
            console.log('✅ 天空盒创建完成');

            this.createLights();
            console.log('✅ 光照创建完成');

            this.createWorld();
            console.log('✅ 世界生成完成');

            this.setupControls();
            console.log('✅ 控制系统设置完成');

            this.setupPointerLock();
            console.log('✅ 指针锁定设置完成');

            this.setupBlockSelector();
            console.log('✅ 方块选择器设置完成');

            this.setupCraftingSystem();
            console.log('✅ 合成系统设置完成');

            this.initPerformanceMonitor();
            console.log('✅ 性能监控初始化完成');

            this.loadSaveData();
            console.log('✅ 存档数据加载完成');

            // 初始化准星状态
            const crosshair = document.getElementById('crosshair');
            if (crosshair) {
                crosshair.style.display = this.isThirdPerson ? 'none' : 'block';
            }

            this.animate();

            // 点击播放背景音乐
            document.addEventListener('click', () => {
                this.playBackgroundMusic();
            }, { once: true });
            console.log('✅ 游戏循环启动完成');

            console.log('🎉 游戏初始化成功！点击屏幕开始游戏。');
        } catch (error) {
            console.error('❌ 游戏初始化失败:', error);
            alert('游戏初始化失败: ' + error.message);
        }
    }

    createScene() {
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0x87CEEB, 50, 200);
    }

    createRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: false
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setClearColor(0x87CEEB);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        document.getElementById('gameContainer').appendChild(this.renderer.domElement);
    }

    createCamera() {
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.copy(this.playerPosition);
    }

    createSkybox() {
        // 创建天空盒几何体
        const skyGeometry = new THREE.SphereGeometry(500, 32, 32);

        // 创建渐变天空材质
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        // 创建天空渐变
        const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, '#87CEEB'); // 天蓝色
        gradient.addColorStop(0.7, '#98D8E8'); // 较亮的蓝色
        gradient.addColorStop(1, '#B0E0E6'); // 浅蓝色

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 添加云朵效果
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * canvas.width;
            const y = Math.random() * canvas.height * 0.6;
            const size = Math.random() * 40 + 20;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }

        const skyTexture = new THREE.CanvasTexture(canvas);

        const skyMaterial = new THREE.MeshBasicMaterial({
            map: skyTexture,
            side: THREE.BackSide
        });

        const skyMesh = new THREE.Mesh(skyGeometry, skyMaterial);
        this.scene.add(skyMesh);
    }

    createLights() {
        // 环境光
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);

        // 太阳光（方向光）
        const sunLight = new THREE.DirectionalLight(0xffffff, 0.8);
        sunLight.position.set(50, 100, 50);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 2048;
        sunLight.shadow.mapSize.height = 2048;
        sunLight.shadow.camera.near = 0.5;
        sunLight.shadow.camera.far = 500;
        sunLight.shadow.camera.left = -100;
        sunLight.shadow.camera.right = 100;
        sunLight.shadow.camera.top = 100;
        sunLight.shadow.camera.bottom = -100;
        this.scene.add(sunLight);
    }

    createWorld() {
        this.world = new WorldGenerator(this.scene);
        this.world = new WorldGenerator(this.scene);
        console.log('🌍 开始生成地形...');
        // 扩大地图尺寸：200x200
        this.world.generateTerrain(200, 200);
        console.log('🌍 地形生成完成，开始 Finalize...');
        this.world.finalizeGeneration(); // 提交批量生成的方块
        console.log('🌍 Finalize 完成');

        // 注释掉怪物生成 - 已禁用
        // this.spawnMonsters();

        // 创建玩家模型
        this.createPlayerModel();
    }

    // 注释掉怪物生成方法 - 已禁用
    /*
    spawnMonsters() {
        const monsterCount = 5; // 增加怪物数量匹配更大的地图
        const playerX = this.playerPosition.x;
        const playerZ = this.playerPosition.z;
        const minSafeDistance = 10; // 怪物与玩家的最小安全距离
        
        for(let i = 0; i < monsterCount; i++) {
            let x, z;
            let attempts = 0;
            
            // 确保怪物不会生成在玩家附近
            do {
                x = Math.random() * 40;
                z = Math.random() * 40;
                const distance = Math.sqrt((x - playerX) * (x - playerX) + (z - playerZ) * (z - playerZ));
                
                if (distance >= minSafeDistance) {
                    break;
                }
                
                attempts++;
            } while (attempts < 50); // 最多尝试50次，防止无限循环
            
            const y = 10; // 高一些，让它们掉下来
            
            const monster = this.createMonster(x, y, z);
            this.monsters.push(monster);
            
            console.log(`🐾 怪物${i+1}生成在位置: (${x.toFixed(1)}, ${y}, ${z.toFixed(1)})，距离玩家: ${Math.sqrt((x - playerX) * (x - playerX) + (z - playerZ) * (z - playerZ)).toFixed(1)}`);
        }
    }
    */

    createPlayerModel() {
        console.log('🧑 创建玩家模型...');

        // 创建玩家组合模型
        this.playerModel = new THREE.Group();

        // 身体 (主体) - 增加尺寸让其更明显
        const bodyGeometry = new THREE.BoxGeometry(1.0, 1.5, 0.5);
        const bodyMaterial = new THREE.MeshLambertMaterial({
            color: 0x2E86C1, // 更鲜明的蓝色衣服
            transparent: false
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = 1.95; // 修正偏移: 0 + 1.95
        body.castShadow = true;
        this.playerModel.add(body);

        // 头部 - 增加尺寸
        const headGeometry = new THREE.BoxGeometry(0.6, 0.6, 0.6);
        const headMaterial = new THREE.MeshLambertMaterial({
            color: 0xFFDBAE, // 肉色
            transparent: false
        });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.y = 3.0; // 修正偏移: 1.05 + 1.95
        head.castShadow = true;
        this.playerModel.add(head);

        // 右臂 - 增加尺寸
        const rightArmGeometry = new THREE.BoxGeometry(0.4, 1.2, 0.4);
        const armMaterial = new THREE.MeshLambertMaterial({
            color: 0xFFDBAE, // 肉色
            transparent: false
        });
        const rightArm = new THREE.Mesh(rightArmGeometry, armMaterial);
        rightArm.position.set(0.7, 2.05, 0); // 修正偏移: 0.1 + 1.95
        rightArm.castShadow = true;
        this.playerModel.add(rightArm);

        // 左臂
        const leftArm = new THREE.Mesh(rightArmGeometry, armMaterial.clone());
        leftArm.position.set(-0.7, 2.05, 0); // 修正偏移: 0.1 + 1.95
        leftArm.castShadow = true;
        this.playerModel.add(leftArm);

        // 右腿 - 增加尺寸
        const legGeometry = new THREE.BoxGeometry(0.4, 1.2, 0.4);
        const legMaterial = new THREE.MeshLambertMaterial({
            color: 0x34495E, // 深灰色裤子
            transparent: false
        });
        const rightLeg = new THREE.Mesh(legGeometry, legMaterial);
        rightLeg.position.set(0.25, 0.6, 0); // 修正偏移: -1.35 + 1.95
        rightLeg.castShadow = true;
        this.playerModel.add(rightLeg);

        // 左腿
        const leftLeg = new THREE.Mesh(legGeometry, legMaterial.clone());
        leftLeg.position.set(-0.25, 0.6, 0); // 修正偏移: -1.35 + 1.95
        leftLeg.castShadow = true;
        this.playerModel.add(leftLeg);

        // 添加眼睛让角色更生动
        const eyeGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        const eyeMaterial = new THREE.MeshLambertMaterial({ color: 0x000000 });

        const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        leftEye.position.set(-0.15, 3.05, 0.25); // 修正偏移: 1.1 + 1.95
        this.playerModel.add(leftEye);

        const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial.clone());
        rightEye.position.set(0.15, 3.05, 0.25); // 修正偏移: 1.1 + 1.95
        this.playerModel.add(rightEye);

        // 设置玩家模型位置
        this.playerModel.position.copy(this.playerPosition);
        this.playerModel.castShadow = true;
        this.playerModel.receiveShadow = true;

        // 保存各部分的引用，用于动画
        this.playerModel.rightArm = rightArm;
        this.playerModel.leftArm = leftArm;
        this.playerModel.rightLeg = rightLeg;
        this.playerModel.leftLeg = leftLeg;
        this.playerModel.head = head;

        this.scene.add(this.playerModel);

        console.log('✅ 玩家模型创建完成，尺寸更大更明显');
    }

    // 注释掉怪物创建方法 - 已禁用
    /*
    createMonster(x, y, z) {
        // 创建简单的立方体怪物
        const geometry = new THREE.BoxGeometry(0.8, 1.6, 0.8);
        const material = new THREE.MeshLambertMaterial({ color: 0x440000 });
        const monster = new THREE.Mesh(geometry, material);
        
        monster.position.set(x, y, z);
        monster.castShadow = true;
        monster.isNight = false;
        
        this.scene.add(monster);
        return monster;
    }
    */

    setupControls() {
        // 键盘事件
        document.addEventListener('keydown', (event) => {
            switch (event.code) {
                case 'KeyW':
                    this.controls.forward = true;
                    break;
                case 'KeyS':
                    this.controls.backward = true;
                    break;
                case 'KeyA':
                    this.controls.left = true;
                    break;
                case 'KeyD':
                    this.controls.right = true;
                    break;
                case 'Space':
                    if (this.onGround) {
                        this.velocity.y = this.jumpForce;
                        this.playFootstepSound();
                    }
                    event.preventDefault();
                    break;
                case 'Escape':
                    if (this.isPointerLocked) {
                        document.exitPointerLock();
                    }
                    break;
                case 'Digit1':
                    this.selectBlockType('grass');
                    break;
                case 'Digit2':
                    this.selectBlockType('stone');
                    break;
                case 'Digit3':
                    this.selectBlockType('wood');
                    break;
                case 'Digit4':
                    this.selectBlockType('leaves');
                    break;
                case 'Digit5':
                    this.selectBlockType('bread');
                    break;
                case 'Digit6':
                    this.selectBlockType('apple');
                    break;
                case 'KeyE':
                    this.switchToFirstPerson(); // E键切换到第一人称
                    break;
                case 'KeyQ':
                    this.switchToThirdPerson(); // Q键切换到第三人称
                    break;
                case 'Tab':
                    this.togglePauseMenu();
                    event.preventDefault();
                    break;
                case 'KeyC':
                    this.toggleCraftingMenu();
                    break;
                case 'KeyV':
                    this.toggleWorldMenu();
                    break;
                case 'KeyF':
                    this.toggleFoodMode(); // F键改为食物模式切换
                    break;
                case 'ShiftLeft':
                case 'ShiftRight':
                    this.isSprinting = true; // 按住Shift冲刺
                    console.log('🏃 冲刺开启');
                    break;
                case 'KeyB':
                    console.log('🌍 按下B键，尝试切换场景');
                    this.toggleBiomeMenu(); // B键打开场景选择
                    break;
            }
        });

        document.addEventListener('keyup', (event) => {
            switch (event.code) {
                case 'KeyW':
                    this.controls.forward = false;
                    break;
                case 'KeyS':
                    this.controls.backward = false;
                    break;
                case 'KeyA':
                    this.controls.left = false;
                    break;
                case 'KeyD':
                    this.controls.right = false;
                    break;
                case 'Space':
                    // 移除跳跃控制状态，因为现在直接在keydown中处理
                    break;
                case 'ShiftLeft':
                case 'ShiftRight':
                    this.isSprinting = false; // 松开Shift停止冲刺
                    break;
            }
        });

        // 窗口大小调整
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    initializeInventory() {
        // 给玩家初始化物品栏，每种方块99个
        const blockTypes = ['grass', 'stone', 'wood', 'leaves', 'bread', 'apple'];

        for (let i = 0; i < blockTypes.length && i < this.inventory.length; i++) {
            this.inventory[i] = {
                type: blockTypes[i],
                count: 99,
                name: this.blockTypes[blockTypes[i]]
            };
        }

        console.log('🎁 物品栏已初始化，每种方块99个！');

        // 延迟更新物品栏显示，确保 DOM 元素已加载
        setTimeout(() => {
            if (typeof this.updateInventoryDisplay === 'function') {
                this.updateInventoryDisplay();
            }
        }, 100);
    }

    setupPointerLock() {
        const instructions = document.getElementById('instructions');
        const gameContainer = document.getElementById('gameContainer');

        if (!instructions || !gameContainer) {
            console.error('❌ 找不到必要的DOM元素');
            return;
        }

        console.log('🎮 设置指针锁定系统...');

        // 检查浏览器是否支持指针锁定
        if (!('pointerLockElement' in document)) {
            console.error('❌ 浏览器不支持指针锁定');
            alert('您的浏览器不支持指针锁定功能，游戏可能无法正常运行');
            return;
        }

        // 点击开始游戏 - 使用多重事件监听
        const startGame = () => {
            console.log('🖱️ 玩家点击屏幕，请求指针锁定...');

            // 先隐藏说明
            instructions.style.display = 'none';

            // 请求指针锁定
            gameContainer.requestPointerLock = gameContainer.requestPointerLock ||
                gameContainer.mozRequestPointerLock ||
                gameContainer.webkitRequestPointerLock;

            if (gameContainer.requestPointerLock) {
                gameContainer.requestPointerLock()
                    .then(() => {
                        console.log('✅ 指针锁定请求成功');
                    })
                    .catch((error) => {
                        console.error('❌ 指针锁定请求失败:', error);
                        instructions.style.display = 'block';
                        alert('无法获取鼠标控制，请再次点击屏幕开始游戏');
                    });
            } else {
                console.error('❌ 浏览器不支持requestPointerLock');
                alert('您的浏览器不支持指针锁定，请使用Chrome或Firefox');
            }
        };

        // 多种事件监听
        gameContainer.addEventListener('click', startGame);
        gameContainer.addEventListener('touchstart', startGame);
        instructions.addEventListener('click', startGame);

        // 指针锁定状态变化事件
        const onPointerLockChange = () => {
            const element = document.pointerLockElement ||
                document.mozPointerLockElement ||
                document.webkitPointerLockElement;

            if (element === gameContainer) {
                this.isPointerLocked = true;
                instructions.style.display = 'none';
                console.log('✅ 指针锁定成功，游戏开始！');

                // 显示游戏开始提示
                setTimeout(() => {
                    console.log('🎮 游戏已启动，使用WASD移动，鼠标控制视角');
                }, 1000);
            } else {
                this.isPointerLocked = false;
                instructions.style.display = 'block';
                console.log('🔓 指针锁定解除');
            }
        };

        // 监听指针锁定状态变化
        document.addEventListener('pointerlockchange', onPointerLockChange, false);
        document.addEventListener('mozpointerlockchange', onPointerLockChange, false);
        document.addEventListener('webkitpointerlockchange', onPointerLockChange, false);

        // 监听指针锁定错误
        const onPointerLockError = (error) => {
            console.error('❌ 指针锁定错误:', error);
            instructions.style.display = 'block';
        };

        document.addEventListener('pointerlockerror', onPointerLockError, false);
        document.addEventListener('mozpointerlockerror', onPointerLockError, false);
        document.addEventListener('webkitpointerlockerror', onPointerLockError, false);

        // 鼠标移动事件
        document.addEventListener('mousemove', (event) => {
            if (this.isPointerLocked) {
                // 更新目标位置，而不是直接更新当前位置
                this.targetMouseX += event.movementX * this.mouseSensitivity;
                this.targetMouseY += event.movementY * this.mouseSensitivity;

                // 严格限制垂直视角，防止倒置（限制在-60度到+60度之间）
                const maxVerticalAngle = Math.PI / 3; // 60度
                this.targetMouseY = Math.max(-maxVerticalAngle, Math.min(maxVerticalAngle, this.targetMouseY));
            }
        });

        // 鼠标点击事件
        document.addEventListener('mousedown', (event) => {
            if (this.isPointerLocked) {
                event.preventDefault();
                if (event.button === 0) { // 左键
                    this.destroyBlock();
                } else if (event.button === 2) { // 右键
                    this.placeBlock();
                }
            }
        });

        // 禁止右键菜单
        document.addEventListener('contextmenu', (event) => {
            if (this.isPointerLocked) {
                event.preventDefault();
            }
        });
    }

    updatePlayer(deltaTime) {
        // 平滑鼠标输入，让视角控制更加稳定
        const smoothingFactor = 0.15; // 平滑系数，值越小越平滑
        this.mouseX += (this.targetMouseX - this.mouseX) * smoothingFactor;
        this.mouseY += (this.targetMouseY - this.mouseY) * smoothingFactor;

        // 确保平滑后的mouseY也在安全范围内，双重保障防止倒置
        const maxVerticalAngle = Math.PI / 3; // 60度
        this.mouseY = Math.max(-maxVerticalAngle, Math.min(maxVerticalAngle, this.mouseY));

        // 应用重力 - 增强重力效果
        if (!this.onGround) {
            this.velocity.y += this.gravity * deltaTime;
            // 限制最大下落速度
            if (this.velocity.y < -20) {
                this.velocity.y = -20;
            }
        }

        // 水平移动输入
        const horizontalVelocity = new THREE.Vector3();
        if (this.controls.forward) horizontalVelocity.z -= 1;
        if (this.controls.backward) horizontalVelocity.z += 1;
        if (this.controls.left) horizontalVelocity.x -= 1;
        if (this.controls.right) horizontalVelocity.x += 1;

        // 标准化并应用速度（冲刺或普通速度）
        if (horizontalVelocity.length() > 0) {
            horizontalVelocity.normalize();
            const currentSpeed = this.isSprinting ? this.sprintSpeed : this.moveSpeed;
            horizontalVelocity.multiplyScalar(currentSpeed);

            // 根据摄像头方向调整移动
            const rotation = new THREE.Euler(0, this.mouseX, 0);
            horizontalVelocity.applyEuler(rotation);

            this.velocity.x = horizontalVelocity.x;
            this.velocity.z = horizontalVelocity.z;

            // 播放脚步声
            if (this.onGround && Math.random() < 0.02) {
                this.playFootstepSound();
            }
        } else {
            // 水平移动阻尼
            this.velocity.x *= 0.8;
            this.velocity.z *= 0.8;
        }

        // 应用速度移动
        const movement = this.velocity.clone().multiplyScalar(deltaTime);

        // X轴碰撞检测
        const newPositionX = this.playerPosition.clone();
        newPositionX.x += movement.x;
        if (!this.checkCollision(newPositionX)) {
            this.playerPosition.x = newPositionX.x;
        } else {
            this.velocity.x = 0;
        }

        // Z轴碰撞检测
        const newPositionZ = this.playerPosition.clone();
        newPositionZ.z += movement.z;
        if (!this.checkCollision(newPositionZ)) {
            this.playerPosition.z = newPositionZ.z;
        } else {
            this.velocity.z = 0;
        }

        // Y轴碰撞检测（垂直移动）- 修复穿透问题
        // 限制最大下落速度，防止穿透方块 (每帧最多下落0.4格)
        const maxFallPerFrame = 0.4;
        let yMovement = movement.y;
        if (yMovement < -maxFallPerFrame) {
            yMovement = -maxFallPerFrame;
        }

        const newPositionY = this.playerPosition.clone();
        newPositionY.y += yMovement;

        if (this.velocity.y < 0) { // 下落
            // 先检查新位置是否碰撞
            if (this.checkGroundCollision(newPositionY)) {
                // 找到地面的精确位置并吸附
                const groundY = this.findGroundLevel(this.playerPosition.x, this.playerPosition.z);
                const targetY = groundY + this.playerHeight / 2;

                // 确保玩家不会陷入地面
                if (this.playerPosition.y > targetY - 0.1) {
                    this.playerPosition.y = targetY;
                }

                this.velocity.y = 0;
                this.onGround = true;
            } else {
                // 额外检查：玩家是否已经低于应有的地面高度（防止穿透后持续下落）
                const groundY = this.findGroundLevel(this.playerPosition.x, this.playerPosition.z);
                const expectedY = groundY + this.playerHeight / 2;

                if (newPositionY.y < expectedY && groundY > 0) {
                    // 已经穿透了地面，强制拉回
                    this.playerPosition.y = expectedY;
                    this.velocity.y = 0;
                    this.onGround = true;
                } else {
                    this.playerPosition.y = newPositionY.y;
                    this.onGround = false;
                }
            }
        } else if (this.velocity.y > 0) { // 上升
            if (this.checkCeilingCollision(newPositionY)) {
                this.velocity.y = 0;
            } else {
                this.playerPosition.y = newPositionY.y;
                this.onGround = false;
            }
        } else {
            // 静止时检查是否还在地面上
            const testPos = this.playerPosition.clone();
            testPos.y -= 0.1;
            this.onGround = this.checkGroundCollision(testPos);

            // 如果不在地面上，开始下落
            if (!this.onGround) {
                // 检查是否应该站在地面上
                const groundY = this.findGroundLevel(this.playerPosition.x, this.playerPosition.z);
                const expectedY = groundY + this.playerHeight / 2;
                if (Math.abs(this.playerPosition.y - expectedY) < 0.5) {
                    this.playerPosition.y = expectedY;
                    this.onGround = true;
                }
            }
        }

        // 更新摄像头位置和旋转
        this.updateCameraPosition();

        // 更新玩家模型位置和动画
        this.updatePlayerModel(deltaTime);
    }

    updateCameraPosition() {
        if (this.isThirdPerson) {
            // 第三人称视角 - 使用球形轨道控制，防止画面反转
            const distance = 8; // 摄像机距离
            const heightOffset = 1.5; // 目标高度（玩家头部）

            // 限制俯仰角，防止反转（-60度到60度）
            // 在mousemove中已经有限制，这里直接使用
            const pitch = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, this.mouseY));
            const yaw = this.mouseX;

            // 计算摄像机位置（球坐标系 转 笛卡尔坐标系）
            // 注意：sin(pitch)控制高度，cos(pitch)控制水平距离
            // 我们希望摄像机在玩家"身后"。当yaw=0时（玩家面向Z轴负方向?），摄像机在Z轴正方向。
            const yOffset = Math.sin(pitch) * distance;
            const hDist = Math.cos(pitch) * distance;
            const xOffset = Math.sin(yaw) * hDist;
            const zOffset = Math.cos(yaw) * hDist;

            const targetPos = this.playerPosition.clone();
            targetPos.y += heightOffset;

            // 设置摄像机位置
            this.camera.position.set(
                targetPos.x + xOffset,
                targetPos.y + yOffset,
                targetPos.z + zOffset
            );

            // 摄像机永远已玩家为中心
            this.camera.lookAt(targetPos);

            // 不需要再手动设置 rotation.z，lookAt 会自动处理
        } else {
            // 第一人称视角 - 从角色眼睛看出去，看不到人偶
            // 摄像头位置设置在玩家头部位置
            const eyePosition = this.playerPosition.clone();
            eyePosition.y += 0.8; // 眼睛高度（略低于头部中心）
            this.camera.position.copy(eyePosition);

            // 使用Euler角设置视角，使用YXZ顺序避免万向锁
            // 这样可以保证视角稳定不会旋转倾斜
            this.camera.rotation.order = 'YXZ';
            this.camera.rotation.y = this.mouseX; // 左右看
            this.camera.rotation.x = this.mouseY; // 上下看
            this.camera.rotation.z = 0; // 强制不倾斜
        }
    }

    updatePlayerModel(deltaTime) {
        if (!this.playerModel) return;

        // 更新玩家模型位置 - 模型脚底在playerModel的y=0，需要对齐玩家胶囊体的脚底
        this.playerModel.position.copy(this.playerPosition);
        this.playerModel.position.y -= this.playerHeight / 2; // 玩家位置是中心点，模型脚底在y=0

        // 更新玩家模型朝向
        this.playerModel.rotation.y = this.mouseX;

        // 检查是否真的在移动（不仅仅是速度不为0，还要检查实际位移）
        const isMoving = this.onGround && (Math.abs(this.velocity.x) > 0.1 || Math.abs(this.velocity.z) > 0.1);

        if (isMoving) {
            // 增强的步行动画 - 只在真正移动时播放
            const time = Date.now() * 0.015;
            const swingAmount = 0.5;

            // 手臂摆动
            this.playerModel.rightArm.rotation.x = Math.sin(time) * swingAmount;
            this.playerModel.leftArm.rotation.x = -Math.sin(time) * swingAmount;

            // 腿部摆动
            this.playerModel.rightLeg.rotation.x = -Math.sin(time) * swingAmount;
            this.playerModel.leftLeg.rotation.x = Math.sin(time) * swingAmount;

            // 添加轻微的身体摇摆（仅移动时）
            this.playerModel.rotation.z = Math.sin(time * 2) * 0.03;

            // 头部轻微摆动（仅移动时）
            if (this.playerModel.head) {
                this.playerModel.head.rotation.x = Math.sin(time * 1.5) * 0.05;
            }
        } else {
            // 静止时保持完全静止的姿势
            this.playerModel.rightArm.rotation.x = 0;
            this.playerModel.leftArm.rotation.x = 0;
            this.playerModel.rightLeg.rotation.x = 0;
            this.playerModel.leftLeg.rotation.x = 0;
            this.playerModel.rotation.z = 0;

            // 头部也保持静止
            if (this.playerModel.head) {
                this.playerModel.head.rotation.x = 0;
            }
        }

        // 跳跃和下落动画（优先级最高）
        if (!this.onGround) {
            if (this.velocity.y > 0) {
                // 跳跃时的姿势 - 手臂向上
                this.playerModel.rightArm.rotation.x = -0.8;
                this.playerModel.leftArm.rotation.x = -0.8;
                this.playerModel.rightLeg.rotation.x = -0.3;
                this.playerModel.leftLeg.rotation.x = -0.3;
            } else if (this.velocity.y < -5) {
                // 快速下落时的姿势 - 手臂向下
                this.playerModel.rightArm.rotation.x = 0.5;
                this.playerModel.leftArm.rotation.x = 0.5;
                this.playerModel.rightLeg.rotation.x = 0.2;
                this.playerModel.leftLeg.rotation.x = 0.2;
            }

            // 空中时身体和头部保持稳定
            this.playerModel.rotation.z = 0;
            if (this.playerModel.head) {
                this.playerModel.head.rotation.x = 0;
            }
        }
    }

    setupBlockSelector() {
        // 初始化方块选择器的纹理预览
        this.updateBlockSelectorUI();

        // 添加点击事件
        document.querySelectorAll('.block-item').forEach((item, index) => {
            item.addEventListener('click', () => {
                const blockType = item.getAttribute('data-block');
                this.selectBlockType(blockType);
            });
        });
    }

    updateBlockSelectorUI() {
        const blockItems = document.querySelectorAll('.block-item');
        blockItems.forEach(item => {
            const blockType = item.getAttribute('data-block');
            const canvas = item.querySelector('canvas');
            const ctx = canvas.getContext('2d');

            // 清空画布
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // 绘制方块纹理预览
            if (blockType === 'grass') {
                this.drawBlockPreview(ctx, '#7CB342', '#8BC34A');
            } else if (blockType === 'stone') {
                this.drawBlockPreview(ctx, '#757575', '#9E9E9E');
            } else if (blockType === 'wood') {
                this.drawBlockPreview(ctx, '#8D6E63', '#A1887F');
            } else if (blockType === 'leaves') {
                this.drawBlockPreview(ctx, '#228B22', '#32CD32');
            } else if (blockType === 'bread') {
                this.drawBlockPreview(ctx, '#D2691E', '#F4A460');
            } else if (blockType === 'apple') {
                this.drawBlockPreview(ctx, '#FF0000', '#FF6347');
            }
        });
    }

    drawBlockPreview(ctx, baseColor, highlightColor) {
        const size = 46;

        // 基础颜色
        ctx.fillStyle = baseColor;
        ctx.fillRect(0, 0, size, size);

        // 添加纹理细节
        ctx.fillStyle = highlightColor;
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * size;
            const y = Math.random() * size;
            const pixelSize = Math.random() * 2 + 1;
            ctx.fillRect(x, y, pixelSize, pixelSize);
        }

        // 添加边框
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, size, size);
    }

    selectBlockType(blockType) {
        this.selectedBlockType = blockType;

        // 更新UI
        document.querySelectorAll('.block-item').forEach(item => {
            item.classList.remove('selected');
        });
        document.querySelector(`[data-block="${blockType}"]`).classList.add('selected');

        // 更新显示
        document.getElementById('currentBlock').textContent = this.blockTypes[blockType];
    }

    getTargetBlock() {
        // 设置射线从摄像头中心发出
        this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);

        // 检测所有场景对象（过滤出方块）
        const intersects = this.raycaster.intersectObjects(this.scene.children);

        for (const intersect of intersects) {
            // 只处理标记为世界方块的对象
            if (intersect.object.userData && intersect.object.userData.isWorldBlock) {
                // 如果是 InstancedMesh，我们需要确保击中了有效的实例（未被隐藏的）
                if (intersect.object.isInstancedMesh) {
                    const matrix = new THREE.Matrix4();
                    intersect.object.getMatrixAt(intersect.instanceId, matrix);
                    // 检查缩放是否为0 (我们用缩放0来"删除"实例)
                    const scale = new THREE.Vector3();
                    matrix.decompose(new THREE.Vector3(), new THREE.Quaternion(), scale);
                    if (scale.x < 0.01) continue; // 跳过已删除的实例
                }

                return {
                    block: intersect.object,
                    instanceId: intersect.instanceId,
                    point: intersect.point,
                    face: intersect.face,
                    normal: intersect.face.normal
                };
            }
        }
        return null;
    }

    destroyBlock() {
        const target = this.getTargetBlock();
        if (target) {
            const block = target.block;

            // 反推方块逻辑坐标: 击中点 - 法线 * 0.5
            const blockX = Math.floor(target.point.x - target.normal.x * 0.5);
            const blockY = Math.floor(target.point.y - target.normal.y * 0.5);
            const blockZ = Math.floor(target.point.z - target.normal.z * 0.5);

            const key = `${blockX},${blockY},${blockZ}`;

            // 确认方块存在于世界数据中
            if (!this.world.worldGrid[key]) return;

            const blockType = this.world.worldGrid[key].blockType; // 从世界数据中获取方块类型

            // 创建破坏粒子效果
            this.createBreakParticles(new THREE.Vector3(blockX + 0.5, blockY + 0.5, blockZ + 0.5), blockType);

            if (block.isInstancedMesh) {
                // InstancedMesh: 将实例缩小到0来隐藏
                const matrix = new THREE.Matrix4();
                block.getMatrixAt(target.instanceId, matrix);
                matrix.scale(new THREE.Vector3(0, 0, 0)); // 缩放为0以隐藏
                block.setMatrixAt(target.instanceId, matrix);
                block.instanceMatrix.needsUpdate = true; // 标记为需要更新
            } else {
                // 普通 Mesh: 直接移除
                this.scene.remove(block);
            }

            // 从世界数据中移除
            delete this.world.worldGrid[key];
            console.log(`破坏了位置 (${blockX}, ${blockY}, ${blockZ}) 的方块`);
        }
    }

    placeBlock() {
        const target = this.getTargetBlock();
        if (target) {
            // 计算新方块位置（沿着法线方向）
            const newPosition = new THREE.Vector3()
                .copy(target.point)
                .add(target.normal.clone().multiplyScalar(0.5))
                .floor();

            // 检查位置是否被占用
            const key = `${newPosition.x},${newPosition.y},${newPosition.z}`;
            if (!this.world.worldGrid[key]) {
                // 检查是否与玩家冲突
                const playerPos = this.playerPosition;
                const distance = newPosition.distanceTo(playerPos);

                if (distance > 1.5) { // 防止在玩家位置放置方块
                    // 检查是否放置食物
                    if (this.selectedBlockType === 'bread' || this.selectedBlockType === 'apple') {
                        this.consumeFood(this.selectedBlockType);
                    } else {
                        this.world.createBlock(newPosition.x, newPosition.y, newPosition.z, this.selectedBlockType);
                        console.log(`放置了${this.blockTypes[this.selectedBlockType]}在位置 (${newPosition.x}, ${newPosition.y}, ${newPosition.z})`);
                    }
                }
            }
        }
    }

    // 碰撞检测系统
    // 统一使用精确的AABB碰撞检测
    checkCollision(position) {
        const range = 1; // 只需要检查相邻方块
        const px = Math.floor(position.x);
        const py = Math.floor(position.y);
        const pz = Math.floor(position.z);

        for (let x = px - range; x <= px + range; x++) {
            for (let y = py - range; y <= py + range; y++) {
                for (let z = pz - range; z <= pz + range; z++) {
                    const key = `${x},${y},${z}`;
                    if (this.world.worldGrid[key]) {
                        // 精确的AABB碰撞检测
                        // 利用我们在 game.js 后面定义的 aabbCollision 方法 (或者直接内联逻辑)
                        // 这里我们直接实现一个简单的 AABB check，避免依赖顺序
                        const blockPos = { x, y, z };
                        if (this.simpleAABBCheck(position, blockPos)) {
                            return true;
                        }
                    }
                }
            }
        }
        return false;
    }

    simpleAABBCheck(playerPos, blockPos) {
        // 玩家包围盒
        const px = playerPos.x;
        const pyCtr = playerPos.y; // 玩家中心Y
        const pz = playerPos.z;

        // 缩小一点点玩家高度，防止站在地面上时被判定为与地面碰撞从而无法移动
        // 原理：站在地面时，py - by = 1.4，阈值也是 1.4。如果相等判定为撞，则无法移动。
        // 我们让碰撞盒稍微短一点点 (0.01)，这样站在地面上时就不会算作碰撞。
        const pr = this.playerRadius;
        const ph = this.playerHeight - 0.1; // 关键修复：略微减小高度

        // 方块包围盒 (中心点 blockPos，半边长 0.5)
        const bx = blockPos.x;
        const by = blockPos.y;
        const bz = blockPos.z;
        const bs = 0.5;

        // AABB 碰撞检测
        const collideX = Math.abs(px - bx) < (pr + bs);
        const collideY = Math.abs(pyCtr - by) < (ph / 2 + bs);
        const collideZ = Math.abs(pz - bz) < (pr + bs);

        return collideX && collideY && collideZ;
    }

    checkGroundCollision(position) {
        // 检查以 position 为中心的包围盒是否与任何方块相交
        // 这里的 position 是预测的下一步位置
        const range = 1;
        const px = Math.floor(position.x);
        const py = Math.floor(position.y - this.playerHeight / 2); // 重点检查脚下
        const pz = Math.floor(position.z);

        for (let x = px - range; x <= px + range; x++) {
            for (let y = py - range; y <= py + range; y++) {
                for (let z = pz - range; z <= pz + range; z++) {
                    const key = `${x},${y},${z}`;
                    if (this.world.worldGrid[key]) {
                        if (this.simpleAABBCheck(position, { x, y, z })) {
                            return true;
                        }
                    }
                }
            }
        }
        return false;
    }

    checkCeilingCollision(position) {
        const minX = Math.floor(position.x - this.playerRadius);
        const maxX = Math.floor(position.x + this.playerRadius);
        const y = Math.floor(position.y + this.playerHeight / 2);
        const minZ = Math.floor(position.z - this.playerRadius);
        const maxZ = Math.floor(position.z + this.playerRadius);

        for (let x = minX; x <= maxX; x++) {
            for (let z = minZ; z <= maxZ; z++) {
                const key = `${x},${y},${z}`;
                if (this.world.worldGrid[key]) {
                    return true;
                }
            }
        }
        return false;
    }

    // 新增：找到精确的地面高度
    findGroundLevel(x, z) {
        const blockX = Math.floor(x);
        const blockZ = Math.floor(z);
        // 从高处向下搜索
        for (let y = 100; y >= 0; y--) {
            const key = `${blockX},${y},${blockZ}`;
            if (this.world.worldGrid[key]) {
                // 方块中心在 y，顶面在 y + 0.5
                // 玩家脚底应该在方块顶面
                return y + 0.5;
            }
        }
        return 0; // 默认地面
    }

    // 脚步声效果
    playFootstepSound() {
        // 创建简单的音频提示
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.setValueAtTime(200 + Math.random() * 100, audioContext.currentTime);
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.1);
    }

    // 菜单管理
    togglePauseMenu() {
        this.isPaused = !this.isPaused;
        const pauseMenu = document.getElementById('pauseMenu');
        if (this.isPaused) {
            pauseMenu.classList.add('visible');
            if (this.isPointerLocked) {
                document.exitPointerLock();
            }
        } else {
            pauseMenu.classList.remove('visible');
        }
    }

    resumeGame() {
        this.isPaused = false;
        document.getElementById('pauseMenu').classList.remove('visible');
    }

    restartGame() {
        // 重置游戏状态
        this.health = this.maxHealth;
        this.hunger = this.maxHunger;
        this.gameTime = 0;
        this.playerPosition.set(20, 20, 20); // 使用正确的中心位置
        this.velocity.set(0, 0, 0);

        // 清理粒子（怪物已禁用）
        for (const particle of this.particles) {
            this.scene.remove(particle.mesh);
        }
        this.particles = [];

        // 重新初始化物品栏，给每种方块99个
        this.initializeInventory();

        this.resumeGame();

        console.log('🎆 游戏已重新开始，物品栏已重新填充！');
    }

    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    }

    toggleFoodMode() {
        // 在食物和建筑方块之间切换
        const foodBlocks = ['bread', 'apple'];
        const buildBlocks = ['grass', 'stone', 'wood', 'leaves'];

        if (foodBlocks.includes(this.selectedBlockType)) {
            this.selectBlockType('grass');
        } else {
            this.selectBlockType('bread');
        }
    }

    toggleCameraView() {
        this.isThirdPerson = !this.isThirdPerson;
        console.log(this.isThirdPerson ? '📹 切换到第三人称视角' : '📹 切换到第一人称视角');

        // 更新玩家模型可见性
        if (this.playerModel) {
            this.playerModel.visible = this.isThirdPerson;
        }
    }

    // 新增：切换到第一人称视角
    switchToFirstPerson() {
        if (this.isThirdPerson) {
            this.isThirdPerson = false;
            console.log('📹 E键 - 切换到第一人称视角（不显示人偶）');

            // 隐藏玩家模型
            if (this.playerModel) {
                this.playerModel.visible = false;
            }

            // 显示切换提示
            this.showViewSwitchTip('第一人称视角 - 从角色眼睛看世界');

            // 显示准星
            const crosshair = document.getElementById('crosshair');
            if (crosshair) crosshair.style.display = 'block';
        }
    }

    // 新增：切换到第三人称视角
    switchToThirdPerson() {
        if (!this.isThirdPerson) {
            this.isThirdPerson = true;
            console.log('📹 Q键 - 切换到第三人称视角（显示人偶）');

            // 显示玩家模型
            if (this.playerModel) {
                this.playerModel.visible = true;
            }

            // 显示切换提示
            this.showViewSwitchTip('第三人称视角 - 观察角色动作');

            // 隐藏准星
            const crosshair = document.getElementById('crosshair');
            if (crosshair) crosshair.style.display = 'none';
        }
    }

    // 显示视角切换提示
    showViewSwitchTip(message) {
        // 在屏幕中央显示提示信息
        const tip = document.createElement('div');
        tip.style.cssText = `
            position: fixed;
            top: 20%;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0, 0, 0, 0.8);
            color: #4CAF50;
            padding: 15px 25px;
            border-radius: 10px;
            font-size: 18px;
            font-weight: bold;
            z-index: 1000;
            border: 2px solid #4CAF50;
            text-align: center;
            min-width: 300px;
        `;
        tip.textContent = message;
        document.body.appendChild(tip);

        // 2秒后自动消失
        setTimeout(() => {
            if (tip.parentNode) {
                document.body.removeChild(tip);
            }
        }, 2000);
    }

    // 生存系统方法
    takeDamage(amount) {
        this.health -= amount;
        if (this.health < 0) this.health = 0;

        // 震动效果
        this.camera.rotation.x += (Math.random() - 0.5) * 0.02;
    }

    heal(amount) {
        this.health += amount;
        if (this.health > this.maxHealth) this.health = this.maxHealth;
    }

    feed(amount) {
        this.hunger += amount;
        if (this.hunger > this.maxHunger) this.hunger = this.maxHunger;

        // 吃东西可以回血
        if (this.hunger > 80) {
            this.heal(amount * 0.2);
        }
    }

    gameOver() {
        alert('游戏结束！你死了。');
        this.restartGame();
    }

    // 粒子效果系统
    createBreakParticles(position, blockType) {
        const particleCount = 8;

        for (let i = 0; i < particleCount; i++) {
            const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
            let material;

            // 根据方块类型决定粒子颜色
            switch (blockType) {
                case 'grass':
                    material = new THREE.MeshBasicMaterial({ color: 0x7CB342 });
                    break;
                case 'stone':
                    material = new THREE.MeshBasicMaterial({ color: 0x757575 });
                    break;
                case 'wood':
                    material = new THREE.MeshBasicMaterial({ color: 0x8D6E63 });
                    break;
                case 'leaves':
                    material = new THREE.MeshBasicMaterial({ color: 0x228B22 });
                    break;
                default:
                    material = new THREE.MeshBasicMaterial({ color: 0x8D6E63 });
            }

            material.transparent = true;
            const mesh = new THREE.Mesh(geometry, material);

            // 设置初始位置
            mesh.position.copy(position);
            mesh.position.add(new THREE.Vector3(
                (Math.random() - 0.5) * 0.5,
                (Math.random() - 0.5) * 0.5,
                (Math.random() - 0.5) * 0.5
            ));

            // 创建粒子对象
            const particle = {
                mesh: mesh,
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 10,
                    Math.random() * 5 + 2,
                    (Math.random() - 0.5) * 10
                ),
                life: 1.0,
                maxLife: 1.0
            };

            this.particles.push(particle);
            this.scene.add(mesh);
        }
    }

    // 食物系统
    consumeFood(foodType) {
        let hungerRestore = 0;
        let healthRestore = 0;

        switch (foodType) {
            case 'bread':
                hungerRestore = 30;
                healthRestore = 5;
                break;
            case 'apple':
                hungerRestore = 20;
                healthRestore = 10;
                break;
        }

        this.feed(hungerRestore);
        this.heal(healthRestore);

        console.log(`吃了${this.blockTypes[foodType]}，恢复了${hungerRestore}饱食度和${healthRestore}生命值`);
    }

    // 合成系统
    setupCraftingSystem() {
        // 初始化物品栏 DOM 元素
        this.initializeInventoryDOM();
        this.setupCraftingEvents();

        // 不再在这里添加物品，由构造函数中的initializeInventory处理
    }

    initializeInventoryDOM() {
        const inventoryGrid = document.getElementById('inventoryGrid');
        for (let i = 0; i < 36; i++) {
            const slot = document.createElement('div');
            slot.className = 'item-slot';
            slot.dataset.slot = i;
            inventoryGrid.appendChild(slot);
        }
    }

    setupCraftingEvents() {
        // 设置拖拽事件
        document.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        document.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        document.addEventListener('mouseup', (e) => this.handleMouseUp(e));
    }

    toggleCraftingMenu() {
        const craftingMenu = document.getElementById('craftingMenu');
        if (craftingMenu.classList.contains('visible')) {
            this.closeCraftingMenu();
        } else {
            this.openCraftingMenu();
        }
    }

    openCraftingMenu() {
        if (this.isPointerLocked) {
            document.exitPointerLock();
        }
        document.getElementById('craftingMenu').classList.add('visible');
        this.updateInventoryDisplay();
    }

    closeCraftingMenu() {
        document.getElementById('craftingMenu').classList.remove('visible');
    }

    addToInventory(itemType, count = 1) {
        // 查找现有堆叠
        for (let i = 0; i < this.inventory.length; i++) {
            if (this.inventory[i] && this.inventory[i].type === itemType) {
                this.inventory[i].count += count;
                this.updateInventoryDisplay();
                return true;
            }
        }

        // 找空槽位
        for (let i = 0; i < this.inventory.length; i++) {
            if (!this.inventory[i]) {
                this.inventory[i] = { type: itemType, count: count };
                this.updateInventoryDisplay();
                return true;
            }
        }

        return false; // 物品栏已满
    }

    updateInventoryDisplay() {
        const inventoryGrid = document.getElementById('inventoryGrid');
        const slots = inventoryGrid.children;

        for (let i = 0; i < this.inventory.length; i++) {
            const slot = slots[i];
            const item = this.inventory[i];

            if (item) {
                slot.className = 'item-slot occupied';
                slot.innerHTML = `
                    <canvas class="item-icon" width="32" height="32"></canvas>
                    <span class="item-count">${item.count}</span>
                `;

                // 绘制物品图标
                const canvas = slot.querySelector('canvas');
                const ctx = canvas.getContext('2d');
                this.drawItemIcon(ctx, item.type);
            } else {
                slot.className = 'item-slot';
                slot.innerHTML = '';
            }
        }
    }

    drawItemIcon(ctx, itemType) {
        ctx.clearRect(0, 0, 32, 32);

        switch (itemType) {
            case 'wood':
                ctx.fillStyle = '#8D6E63';
                break;
            case 'stone':
                ctx.fillStyle = '#757575';
                break;
            case 'stick':
                ctx.fillStyle = '#D2691E';
                break;
            case 'wood_pickaxe':
                ctx.fillStyle = '#8B4513';
                break;
            case 'stone_pickaxe':
                ctx.fillStyle = '#696969';
                break;
            default:
                ctx.fillStyle = '#666';
        }

        ctx.fillRect(4, 4, 24, 24);
    }

    // 合成配方
    checkCraftingRecipe() {
        const recipes = [
            {
                pattern: [null, null, null, null, 'wood', null, null, 'wood', null],
                result: { type: 'stick', count: 4 }
            },
            {
                pattern: ['wood', 'wood', 'wood', null, 'stick', null, null, 'stick', null],
                result: { type: 'wood_pickaxe', count: 1 }
            },
            {
                pattern: ['stone', 'stone', 'stone', null, 'stick', null, null, 'stick', null],
                result: { type: 'stone_pickaxe', count: 1 }
            }
        ];

        for (const recipe of recipes) {
            if (this.matchesPattern(recipe.pattern)) {
                return recipe.result;
            }
        }

        return null;
    }

    matchesPattern(pattern) {
        for (let i = 0; i < 9; i++) {
            const gridItem = this.craftingGrid[i];
            const patternItem = pattern[i];

            if (!gridItem && !patternItem) continue;
            if (!gridItem || !patternItem) return false;
            if (gridItem.type !== patternItem) return false;
        }
        return true;
    }

    // 拖拽系统
    handleMouseDown(e) {
        if (!document.getElementById('craftingMenu').classList.contains('visible')) return;

        const slot = e.target.closest('.item-slot');
        if (slot && slot.classList.contains('occupied')) {
            this.isDragging = true;
            this.dragSlot = slot;
            // 创建拖拽图标
            this.createDragIcon(e.clientX, e.clientY, slot);
        }
    }

    handleMouseMove(e) {
        if (this.isDragging && this.dragIcon) {
            this.dragIcon.style.left = (e.clientX - 16) + 'px';
            this.dragIcon.style.top = (e.clientY - 16) + 'px';
        }
    }

    handleMouseUp(e) {
        if (this.isDragging) {
            const targetSlot = e.target.closest('.item-slot');
            if (targetSlot && targetSlot !== this.dragSlot) {
                this.swapItems(this.dragSlot, targetSlot);
            }

            if (this.dragIcon) {
                document.body.removeChild(this.dragIcon);
                this.dragIcon = null;
            }

            this.isDragging = false;
            this.dragSlot = null;
        }
    }

    createDragIcon(x, y, slot) {
        this.dragIcon = document.createElement('div');
        this.dragIcon.className = 'drag-item';
        this.dragIcon.innerHTML = slot.innerHTML;
        this.dragIcon.style.left = (x - 16) + 'px';
        this.dragIcon.style.top = (y - 16) + 'px';
        document.body.appendChild(this.dragIcon);
    }

    swapItems(slot1, slot2) {
        const temp = slot1.innerHTML;
        slot1.innerHTML = slot2.innerHTML;
        slot2.innerHTML = temp;

        const tempClass = slot1.className;
        slot1.className = slot2.className;
        slot2.className = tempClass;
    }

    // 世界管理系统
    toggleWorldMenu() {
        const worldMenu = document.getElementById('worldMenu');
        if (worldMenu.style.display === 'block') {
            this.closeWorldMenu();
        } else {
            this.openWorldMenu();
        }
    }

    openWorldMenu() {
        if (this.isPointerLocked) {
            document.exitPointerLock();
        }
        document.getElementById('worldMenu').style.display = 'block';
        this.updateSaveSlots();
    }

    closeWorldMenu() {
        document.getElementById('worldMenu').style.display = 'none';
    }

    saveWorld(slotIndex = 0) {
        const worldData = {
            playerPosition: {
                x: this.playerPosition.x,
                y: this.playerPosition.y,
                z: this.playerPosition.z
            },
            health: this.health,
            hunger: this.hunger,
            gameTime: this.gameTime,
            inventory: this.inventory,
            blocks: [],
            timestamp: Date.now()
        };

        // 保存世界方块数据
        // TODO: 适配 InstancedMesh 架构的存档系统
        /*
        for (const [key, block] of Object.entries(this.world.worldGrid)) {
            const [x, y, z] = key.split(',').map(Number);
            // 简单判断是否是运行时方块 (Mesh)
            if (block.isMesh) {
                worldData.blocks.push({
                    x, y, z,
                    type: block.userData.blockType
                });
            }
        }
        */

        localStorage.setItem(`minecraft_save_${slotIndex}`, JSON.stringify(worldData));
        console.log(`世界已保存到槽位 ${slotIndex}`);
        this.updateSaveSlots();
    }

    loadWorld(slotIndex = 0) {
        const saveData = localStorage.getItem(`minecraft_save_${slotIndex}`);
        if (!saveData) {
            console.log('没有找到存档');
            return false;
        }

        try {
            const worldData = JSON.parse(saveData);

            // 清空当前世界
            this.clearWorld();

            // 恢复玩家数据
            this.playerPosition.set(worldData.playerPosition.x, worldData.playerPosition.y, worldData.playerPosition.z);
            this.health = worldData.health || this.maxHealth;
            this.hunger = worldData.hunger || this.maxHunger;
            this.gameTime = worldData.gameTime || 0;
            this.inventory = worldData.inventory || new Array(36).fill(null);

            // 重建世界方块
            for (const blockData of worldData.blocks) {
                this.world.createBlock(blockData.x, blockData.y, blockData.z, blockData.type);
            }

            this.updateInventoryDisplay();
            console.log(`世界已从槽位 ${slotIndex} 加载`);
            return true;
        } catch (error) {
            console.error('加载存档失败:', error);
            return false;
        }
    }

    clearWorld() {
        // 清理所有方块 (适配 InstancedMesh)
        if (this.world) {
            // 1. 清理 InstancedMesh (批量生成的环境)
            if (this.world.instancedMeshes) {
                for (const mesh of this.world.instancedMeshes) {
                    this.scene.remove(mesh);
                    if (mesh.geometry) mesh.geometry.dispose();
                    // Material 复用，不dispose
                }
                this.world.instancedMeshes = [];
            }

            // 2. 清理 worldGrid 中的独立 Mesh (运行时放置/交互生成的)
            if (this.world.worldGrid) {
                for (const key in this.world.worldGrid) {
                    const obj = this.world.worldGrid[key];
                    if (obj && obj.isMesh) {
                        this.scene.remove(obj);
                        if (obj.geometry) obj.geometry.dispose();
                    }
                }
                this.world.worldGrid = {};
            }

            // 3. 兼容旧代码清理
            if (this.world.blocks) {
                for (const block of this.world.blocks) {
                    this.scene.remove(block);
                }
                this.world.blocks = [];
            }
        }

        // 怪物系统已禁用，跳过怪物清理
        // if (this.monsters) {
        //     for (const monster of this.monsters) {
        //         this.scene.remove(monster);
        //     }
        //     this.monsters = [];
        // }

        // 清理粒子
        if (this.particles) {
            for (const particle of this.particles) {
                this.scene.remove(particle.mesh);
            }
            this.particles = [];
        }
    }

    updateSaveSlots() {
        const saveSlots = document.getElementById('saveSlots');
        saveSlots.innerHTML = '';

        for (let i = 0; i < 5; i++) {
            const saveData = localStorage.getItem(`minecraft_save_${i}`);
            const slotDiv = document.createElement('div');
            slotDiv.style.cssText = 'margin: 10px 0; padding: 10px; background: rgba(255,255,255,0.1); border-radius: 5px;';

            if (saveData) {
                try {
                    const data = JSON.parse(saveData);
                    const date = new Date(data.timestamp).toLocaleString();
                    slotDiv.innerHTML = `
                        <div>存档 ${i + 1} - ${date}</div>
                        <button onclick="game.loadWorld(${i})" style="margin: 5px;">加载</button>
                        <button onclick="game.saveWorld(${i})" style="margin: 5px;">保存</button>
                        <button onclick="game.deleteSave(${i})" style="margin: 5px;">删除</button>
                    `;
                } catch (e) {
                    slotDiv.innerHTML = `
                        <div>存档 ${i + 1} - 损坏的数据</div>
                        <button onclick="game.deleteSave(${i})" style="margin: 5px;">删除</button>
                    `;
                }
            } else {
                slotDiv.innerHTML = `
                    <div>存档 ${i + 1} - 空</div>
                    <button onclick="game.saveWorld(${i})" style="margin: 5px;">保存</button>
                `;
            }

            saveSlots.appendChild(slotDiv);
        }
    }

    deleteSave(slotIndex) {
        if (confirm('确定删除这个存档吗？')) {
            localStorage.removeItem(`minecraft_save_${slotIndex}`);
            this.updateSaveSlots();
        }
    }

    loadSaveData() {
        // 尝试加载最后一次的游戏
        const lastSave = localStorage.getItem('minecraft_last_save');
        if (lastSave) {
            this.loadWorld(parseInt(lastSave));
        }
    }

    createNewWorld() {
        if (confirm('创建新世界将清空当前数据，确定继续吗？')) {
            this.restartGame();
            this.closeWorldMenu();
        }
    }

    // ========== 场景系统 ==========
    toggleBiomeMenu() {
        console.log('🌍 toggleBiomeMenu 被调用');
        const biomeMenu = document.getElementById('biomeMenu');
        console.log('biomeMenu 元素:', biomeMenu);

        if (biomeMenu) {
            const currentDisplay = window.getComputedStyle(biomeMenu).display;
            console.log('当前显示状态:', currentDisplay);

            if (currentDisplay === 'block') {
                this.closeBiomeMenu();
            } else {
                this.openBiomeMenu();
            }
        } else {
            console.error('❌ 找不到 biomeMenu 元素！');
        }
    }

    openBiomeMenu() {
        console.log('📂 打开场景菜单');
        const biomeMenu = document.getElementById('biomeMenu');
        if (biomeMenu) {
            biomeMenu.style.display = 'block';

            // 退出指针锁定以便点击菜单
            if (document.pointerLockElement) {
                document.exitPointerLock();
            }

            // 更新当前选中状态
            const buttons = biomeMenu.querySelectorAll('.biome-btn');
            buttons.forEach(btn => {
                btn.classList.remove('active');
                if (btn.dataset.biome === this.currentBiome) {
                    btn.classList.add('active');
                }
            });
            console.log('✅ 场景菜单已打开');
        }
    }

    closeBiomeMenu() {
        const biomeMenu = document.getElementById('biomeMenu');
        if (biomeMenu) {
            biomeMenu.style.display = 'none';
        }
    }

    switchBiome(biomeType) {
        if (this.currentBiome === biomeType) {
            this.closeBiomeMenu();
            return;
        }

        console.log(`🌍 切换场景: ${this.biomeNames[this.currentBiome]} → ${this.biomeNames[biomeType]}`);
        this.currentBiome = biomeType;

        // 显示加载提示
        this.showBiomeSwitchTip(`正在加载 ${this.biomeNames[biomeType]}...`);

        // 清除旧世界
        this.clearWorld();

        // 更新天空盒
        this.updateSkyboxForBiome(biomeType);

        // 生成新场景 (扩大到 200x200)
        this.world = new WorldGenerator(this.scene, biomeType);
        this.world.generateTerrain(200, 200, biomeType);

        // 重置玩家位置 (地图变大，放在中心)
        this.playerPosition.set(100, 30, 100);
        this.velocity.set(0, 0, 0);

        // 重新创建玩家模型
        if (this.playerModel) {
            this.scene.remove(this.playerModel);
        }
        this.createPlayerModel();

        // 更新UI显示
        const biomeDisplay = document.getElementById('biomeDisplay');
        if (biomeDisplay) {
            biomeDisplay.textContent = this.biomeNames[biomeType];
        }

        this.closeBiomeMenu();
        this.showBiomeSwitchTip(`已切换到 ${this.biomeNames[biomeType]}！`);
    }

    updateSkyboxForBiome(biomeType) {
        // 移除旧天空盒
        const oldSkybox = this.scene.children.find(child => child.geometry && child.geometry.type === 'SphereGeometry' && child.geometry.parameters.radius === 500);
        if (oldSkybox) {
            this.scene.remove(oldSkybox);
        }

        // 创建新天空盒
        const skyGeometry = new THREE.SphereGeometry(500, 32, 32);
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        let gradient;
        let cloudColor;

        switch (biomeType) {
            case 'desert':
                // 沙漠天空 - 炎热的橙黄色
                gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
                gradient.addColorStop(0, '#FFB347'); // 橙黄色
                gradient.addColorStop(0.5, '#FFCC80');
                gradient.addColorStop(1, '#FFE4B5');
                cloudColor = 'rgba(255, 255, 255, 0.4)';
                this.scene.fog = new THREE.Fog(0xFFE4B5, 50, 200);
                this.renderer.setClearColor(0xFFE4B5);
                break;
            case 'beach':
                // 沙滩天空 - 热带蓝绿色
                gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
                gradient.addColorStop(0, '#00CED1'); // 深青色
                gradient.addColorStop(0.5, '#40E0D0');
                gradient.addColorStop(1, '#AFEEEE');
                cloudColor = 'rgba(255, 255, 255, 0.6)';
                this.scene.fog = new THREE.Fog(0xAFEEEE, 50, 200);
                this.renderer.setClearColor(0xAFEEEE);
                break;
            case 'sakura':
                // 樱花街道天空 - 粉紫色
                gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
                gradient.addColorStop(0, '#FFB7C5'); // 樱花粉
                gradient.addColorStop(0.5, '#FFC0CB');
                gradient.addColorStop(1, '#FFF0F5');
                cloudColor = 'rgba(255, 192, 203, 0.5)';
                this.scene.fog = new THREE.Fog(0xFFF0F5, 50, 200);
                this.renderer.setClearColor(0xFFF0F5);
                break;
            default: // forest
                gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
                gradient.addColorStop(0, '#87CEEB');
                gradient.addColorStop(0.5, '#98D8E8');
                gradient.addColorStop(1, '#B0E0E6');
                cloudColor = 'rgba(255, 255, 255, 0.8)';
                this.scene.fog = new THREE.Fog(0x87CEEB, 50, 200);
                this.renderer.setClearColor(0x87CEEB);
        }

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 添加云朵
        ctx.fillStyle = cloudColor;
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * canvas.width;
            const y = Math.random() * canvas.height * 0.6;
            const size = Math.random() * 40 + 20;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }

        const skyTexture = new THREE.CanvasTexture(canvas);
        const skyMaterial = new THREE.MeshBasicMaterial({
            map: skyTexture,
            side: THREE.BackSide
        });

        const skyMesh = new THREE.Mesh(skyGeometry, skyMaterial);
        this.scene.add(skyMesh);
    }

    showBiomeSwitchTip(message) {
        let tip = document.getElementById('biomeTip');
        if (!tip) {
            tip = document.createElement('div');
            tip.id = 'biomeTip';
            tip.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(0, 0, 0, 0.8);
                color: white;
                padding: 20px 40px;
                border-radius: 10px;
                font-size: 18px;
                z-index: 1000;
                pointer-events: none;
                transition: opacity 0.3s;
            `;
            document.body.appendChild(tip);
        }

        tip.textContent = message;
        tip.style.opacity = '1';

        setTimeout(() => {
            tip.style.opacity = '0';
        }, 2000);
    }


    updateVisibility() {
        // InstancedMesh 自动处理了大部分性能问题
        // 这里保留方法框架以避免报错，但不再执行手动剔除
        return;
    }

    // 优化碰撞检测
    checkCollisionOptimized(position) {
        // 只检查玩家周围的方块
        const range = 2;
        const px = Math.floor(position.x);
        const py = Math.floor(position.y);
        const pz = Math.floor(position.z);

        for (let x = px - range; x <= px + range; x++) {
            for (let y = py - range; y <= py + range; y++) {
                for (let z = pz - range; z <= pz + range; z++) {
                    const key = `${x},${y},${z}`;
                    if (this.world.worldGrid[key]) {
                        // 精确的AABB碰撞检测
                        if (this.aabbCollision(position, { x, y, z })) {
                            return true;
                        }
                    }
                }
            }
        }
        return false;
    }

    aabbCollision(playerPos, blockPos) {
        const px = playerPos.x;
        const py = playerPos.y - this.playerHeight / 2;
        const pz = playerPos.z;
        const pr = this.playerRadius;
        const ph = this.playerHeight;

        return (px + pr > blockPos.x - 0.5 && px - pr < blockPos.x + 0.5 &&
            py + ph > blockPos.y - 0.5 && py < blockPos.y + 0.5 &&
            pz + pr > blockPos.z - 0.5 && pz - pr < blockPos.z + 0.5);
    }

    // 错误处理和性能监控
    initPerformanceMonitor() {
        this.performanceStats = {
            frameCount: 0,
            lastTime: performance.now(),
            renderTime: 0,
            updateTime: 0
        };

        // 监控错误
        window.addEventListener('error', (e) => {
            console.error('游戏错误:', e.error);
            this.handleGameError(e.error);
        });

        // 监控内存使用
        if (performance.memory) {
            setInterval(() => {
                const memInfo = performance.memory;
                if (memInfo.usedJSHeapSize > memInfo.jsHeapSizeLimit * 0.9) {
                    console.warn('内存使用过高，进行垃圾回收...');
                    this.performGarbageCollection();
                }
            }, 10000);
        }
    }

    handleGameError(error) {
        // 尝试恢复游戏状态
        try {
            if (error.message.includes('WebGL')) {
                this.handleWebGLError();
            } else if (error.message.includes('memory')) {
                this.performGarbageCollection();
            }
        } catch (e) {
            console.error('错误恢复失败:', e);
            alert('游戏遇到严重错误，将重新开始');
            this.restartGame();
        }
    }

    handleWebGLError() {
        // 降低渲染质量
        this.renderer.setPixelRatio(1);
        this.renderDistance = Math.min(this.renderDistance, 30);
        console.log('已降低渲染质量以应对WebGL错误');
    }

    performGarbageCollection() {
        // 清理不必要的对象
        this.particles = this.particles.filter(p => p.life > 0);

        // 清理远距离的怪物
        this.monsters = this.monsters.filter(monster => {
            const distance = monster.position.distanceTo(this.playerPosition);
            if (distance > 100) {
                this.scene.remove(monster);
                return false;
            }
            return true;
        });
    }

    updateUI() {
        // 更新FPS
        this.frameCount++;
        const now = performance.now();
        if (now - this.lastTime >= 1000) {
            const fps = Math.round(this.frameCount * 1000 / (now - this.lastTime));
            document.getElementById('fps').textContent = fps;
            this.frameCount = 0;
            this.lastTime = now;
        }

        // 更新位置显示
        const pos = this.playerPosition;
        document.getElementById('position').textContent =
            `${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}`;

        // 更新冲刺状态和场景显示
        const biomeDisplay = document.getElementById('biomeDisplay');
        if (biomeDisplay) {
            const sprintIndicator = this.isSprinting ? ' 🏃💨' : '';
            biomeDisplay.textContent = this.biomeNames[this.currentBiome] + sprintIndicator;
        }

        // 更新生存统计
        this.updateHealthUI();
        this.updateHungerUI();
        this.updateTimeUI();
    }

    updateHealthUI() {
        const healthPercent = (this.health / this.maxHealth) * 100;
        document.getElementById('healthBar').style.width = healthPercent + '%';
        document.getElementById('healthText').textContent = `${Math.ceil(this.health)}/${this.maxHealth}`;
    }

    updateHungerUI() {
        const hungerPercent = (this.hunger / this.maxHunger) * 100;
        document.getElementById('hungerBar').style.width = hungerPercent + '%';
        document.getElementById('hungerText').textContent = `${Math.ceil(this.hunger)}/${this.maxHunger}`;
    }

    updateTimeUI() {
        const hours = Math.floor(this.gameTime / 60) % 24;
        const minutes = Math.floor(this.gameTime % 60);
        const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
        document.getElementById('timeDisplay').textContent = timeString;
    }

    playBackgroundMusic() {
        if (this.audioContext) return; // 已经开始播放

        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.audioContext = new AudioContext();

            // 欢快的背景音乐 - 跳跃的音符
            const playNote = (notes, duration) => {
                const now = this.audioContext.currentTime;
                notes.forEach((frequency, index) => {
                    const osc = this.audioContext.createOscillator();
                    const gain = this.audioContext.createGain();

                    osc.type = 'triangle'; // 三角波比正弦波更明亮
                    osc.frequency.value = frequency;

                    osc.connect(gain);
                    gain.connect(this.audioContext.destination);

                    // 短促的断奏 (Staccato)
                    const startTime = now + index * 0.05; // 稍微错开增加层次感
                    gain.gain.setValueAtTime(0, startTime);
                    gain.gain.linearRampToValueAtTime(0.02, startTime + 0.05); // 音量只需很小
                    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.3); // 快速衰减

                    osc.start(startTime);
                    osc.stop(startTime + 0.4);
                });
            };

            // 欢快的旋律序列
            let step = 0;
            const melody = [
                // C Major Arpeggio
                [261.63, 329.63, 392.00], // C
                [261.63, 329.63, 392.00], // C
                [392.00, 493.88, 587.33], // G
                [392.00, 493.88, 587.33], // G
                [440.00, 523.25, 659.25], // Am
                [440.00, 523.25, 659.25], // Am
                [349.23, 440.00, 523.25], // F
                [392.00, 493.88, 587.33]  // G
            ];

            const scheduleMusic = () => {
                const chord = melody[step % melody.length];
                playNote(chord, 0.4);
                step++;
                // 节奏：每秒2拍 (120 BPM)
                setTimeout(scheduleMusic, 500);
            };

            scheduleMusic();
            console.log('🎵 背景音乐开始播放');
        } catch (e) {
            console.error('播放音乐失败:', e);
        }
    }

    updateSurvival(deltaTime) {
        // 饱食度下降
        this.hunger -= this.hungerDecayRate * deltaTime;
        if (this.hunger < 0) this.hunger = 0;

        // 饥饿时扣血
        if (this.hunger <= 0) {
            this.health -= 5 * deltaTime;
            if (this.health < 0) this.health = 0;
        }

        // 游戏结束检查
        if (this.health <= 0) {
            this.gameOver();
        }
    }

    updateParticles(deltaTime) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            particle.life -= deltaTime;

            if (particle.life <= 0) {
                this.scene.remove(particle.mesh);
                this.particles.splice(i, 1);
            } else {
                // 更新粒子位置
                particle.velocity.y -= 20 * deltaTime; // 重力
                particle.mesh.position.add(particle.velocity.clone().multiplyScalar(deltaTime));
                particle.mesh.material.opacity = particle.life / particle.maxLife;
            }
        }
    }

    updateDayNight(deltaTime) {
        this.gameTime += deltaTime;

        // 计算是否是夜晚
        const dayProgress = (this.gameTime / 60) % this.dayDuration;
        const isNight = dayProgress > this.dayDuration * 0.5;

        // 更新光照
        const sunLight = this.scene.children.find(child => child.type === 'DirectionalLight');
        if (sunLight) {
            if (isNight) {
                sunLight.intensity = 0.3;
                sunLight.color.setHex(0x4444ff);
            } else {
                sunLight.intensity = 0.8;
                sunLight.color.setHex(0xffffff);
            }
        }

        // 怪物状态更新已禁用
        /*
        for(const monster of this.monsters) {
            monster.isNight = isNight;
        }
        */
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        if (!this.isPaused) {
            const deltaTime = 0.016; // 假设60FPS

            this.updatePlayer(deltaTime);
            this.updateSurvival(deltaTime);
            this.updateParticles(deltaTime);
            // this.updateMonsters(deltaTime); // 已禁用怪物更新
            this.updateDayNight(deltaTime);
            this.updateVisibility();
        }

        this.updateUI();
        this.renderer.render(this.scene, this.camera);
    }
}

// 世界生成器类
class WorldGenerator {
    constructor(scene) {
        this.scene = scene;
        this.blocks = []; // 兼容旧代码，保持为空
        this.worldGrid = {}; // 存储方块数据的对象: "x,y,z" -> { type, instanceId, mesh }

        // 材质缓存
        this.materials = {};
        this.textures = {};

        // 批量渲染数据
        this.batchMode = false;
        this.batchData = new Map(); // type -> { matrices: [], colors: [], positions: [] }
        this.instancedMeshes = []; // 存储所有生成的 InstancedMesh

        this.initTextures();
        this.initMaterials(); // 预初始化材质
    }

    initMaterials() {
        const stdParams = { roughness: 0.8, metalness: 0.1 };

        // 辅助函数：针对六面材质
        const createSixSidedMat = (side, top, bottom) => [
            new THREE.MeshStandardMaterial({ map: side, ...stdParams }), // Right
            new THREE.MeshStandardMaterial({ map: side, ...stdParams }), // Left
            new THREE.MeshStandardMaterial({ map: top, roughness: 1.0, metalness: 0.0 }), // Top
            new THREE.MeshStandardMaterial({ map: bottom, ...stdParams }), // Bottom
            new THREE.MeshStandardMaterial({ map: side, ...stdParams }), // Front
            new THREE.MeshStandardMaterial({ map: side, ...stdParams })  // Back
        ];

        const createSingleMat = (map, params = {}) => new THREE.MeshStandardMaterial({ map, ...stdParams, ...params });

        this.materials['grass'] = createSixSidedMat(this.grassSideTexture, this.grassTopTexture, this.dirtTexture);
        this.materials['wood'] = createSixSidedMat(this.woodTexture, this.woodTopTexture, this.woodTopTexture);

        this.materials['stone'] = createSingleMat(this.stoneTexture, { roughness: 0.6, metalness: 0.2 });
        this.materials['dirt'] = createSingleMat(this.dirtTexture);
        this.materials['leaves'] = createSingleMat(this.leavesTexture, { transparent: true, opacity: 0.8 });
        this.materials['sand'] = createSingleMat(this.sandTexture, { roughness: 1.0, metalness: 0.0 });
        this.materials['water'] = createSingleMat(this.waterTexture, { transparent: true, opacity: 0.7, roughness: 0.1, metalness: 0.1 });
        this.materials['cactus'] = createSingleMat(this.cactusTexture);
        this.materials['snow'] = createSingleMat(this.snowTexture || this.grassTopTexture); // Fallback

        // 为其他简单方块创建默认材质
        const simpleTypes = ['bread', 'apple', 'palmWood', 'palmLeaves', 'sakuraWood', 'sakuraLeaves', 'stonePath', 'coal_block'];
        simpleTypes.forEach(type => {
            let tex = this[`${type}Texture`];
            // 尝试查找贴图，如果没有则用默认的
            if (!tex && type === 'coal_block') tex = null; // 特殊处理

            if (tex) {
                this.materials[type] = createSingleMat(tex,
                    type.includes('Leaves') ? { transparent: true, opacity: 0.85 } : {}
                );
            }
        });

        // 特殊：彩色和火焰材质是动态的，通常不直接缓存单一实例（除非用 color attribute）
        // 对于 InstancedMesh，我们可以通过 instanceColor 来改变颜色
        this.materials['colored'] = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.0 });
        this.materials['fire'] = new THREE.MeshStandardMaterial({ color: 0xff4500, emissive: 0xff4500, emissiveIntensity: 3.0 });
    }

    initTextures() {
        // 创建草地方块纹理
        this.grassTopTexture = this.createGrassTopTexture();
        this.grassSideTexture = this.createGrassSideTexture();
        this.dirtTexture = this.createDirtTexture();

        // 创建石头纹理
        this.stoneTexture = this.createStoneTexture();

        // 创建木头纹理
        this.woodTexture = this.createWoodTexture();
        this.woodTopTexture = this.createWoodTopTexture();

        // 创建树叶纹理
        this.leavesTexture = this.createLeavesTexture();

        // 创建食物纹理
        this.breadTexture = this.createBreadTexture();
        this.appleTexture = this.createAppleTexture();

        // 场景特有纹理
        this.sandTexture = this.createSandTexture();
        this.waterTexture = this.createWaterTexture();
        this.sakuraLeavesTexture = this.createSakuraLeavesTexture();
        this.sakuraWoodTexture = this.createSakuraWoodTexture();
        this.stonePathTexture = this.createStonePathTexture();
        this.cactusTexture = this.createCactusTexture();
        this.palmWoodTexture = this.createPalmWoodTexture();
        this.palmLeavesTexture = this.createPalmLeavesTexture();
    }

    createGrassTopTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 128; // 更高分辨率
        canvas.height = 128;
        const ctx = canvas.getContext('2d');

        // 渐变基础色
        const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 90);
        gradient.addColorStop(0, '#8BC34A');
        gradient.addColorStop(0.5, '#7CB342');
        gradient.addColorStop(1, '#689F38');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 128, 128);

        // 添加草叶纹理 - 多层
        const grassColors = ['#9CCC65', '#8BC34A', '#7CB342', '#689F38', '#558B2F'];
        for (let layer = 0; layer < 3; layer++) {
            for (let i = 0; i < 80; i++) {
                const x = Math.random() * 128;
                const y = Math.random() * 128;
                const length = Math.random() * 8 + 4;
                const angle = Math.random() * Math.PI * 2;

                ctx.strokeStyle = grassColors[Math.floor(Math.random() * grassColors.length)];
                ctx.lineWidth = Math.random() * 2 + 0.5;
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
                ctx.stroke();
            }
        }

        // 添加高光斑点
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        for (let i = 0; i < 30; i++) {
            const x = Math.random() * 128;
            const y = Math.random() * 128;
            const size = Math.random() * 4 + 2;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }

        // 添加阴影斑点
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * 128;
            const y = Math.random() * 128;
            const size = Math.random() * 5 + 2;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestMipmapLinearFilter;
        return texture;
    }

    createGrassSideTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 上半部分绿色
        ctx.fillStyle = '#7CB342';
        ctx.fillRect(0, 0, 64, 16);

        // 下半部分土色
        ctx.fillStyle = '#8D6E63';
        ctx.fillRect(0, 16, 64, 48);

        // 添加纹理
        ctx.fillStyle = '#6D4C41';
        for (let i = 0; i < 80; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 48 + 16;
            const size = Math.random() * 2 + 1;
            ctx.fillRect(x, y, size, size);
        }

        return new THREE.CanvasTexture(canvas);
    }

    createDirtTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 基础土色
        ctx.fillStyle = '#8D6E63';
        ctx.fillRect(0, 0, 64, 64);

        // 添加纹理细节
        ctx.fillStyle = '#6D4C41';
        for (let i = 0; i < 150; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 3 + 1;
            ctx.fillRect(x, y, size, size);
        }

        // 添加亮色细节
        ctx.fillStyle = '#A1887F';
        for (let i = 0; i < 80; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 2 + 1;
            ctx.fillRect(x, y, size, size);
        }

        return new THREE.CanvasTexture(canvas);
    }

    createStoneTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');

        // 渐变基础色
        const gradient = ctx.createLinearGradient(0, 0, 128, 128);
        gradient.addColorStop(0, '#6B7280');
        gradient.addColorStop(0.5, '#4B5563');
        gradient.addColorStop(1, '#374151');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 128, 128);

        // 添加石头裂缝
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 15; i++) {
            const startX = Math.random() * 128;
            const startY = Math.random() * 128;
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            let x = startX, y = startY;
            for (let j = 0; j < 5; j++) {
                x += (Math.random() - 0.5) * 20;
                y += Math.random() * 15;
                ctx.lineTo(x, y);
            }
            ctx.stroke();
        }

        // 添加石头斑点 - 亮色
        ctx.fillStyle = 'rgba(156, 163, 175, 0.5)';
        for (let i = 0; i < 60; i++) {
            const x = Math.random() * 128;
            const y = Math.random() * 128;
            const size = Math.random() * 6 + 2;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }

        // 添加石头斑点 - 暗色
        ctx.fillStyle = 'rgba(31, 41, 55, 0.4)';
        for (let i = 0; i < 40; i++) {
            const x = Math.random() * 128;
            const y = Math.random() * 128;
            const size = Math.random() * 5 + 2;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }

        // 添加闪光点
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * 128;
            const y = Math.random() * 128;
            ctx.fillRect(x, y, 2, 2);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        return texture;
    }

    createWoodTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');

        // 渐变基础木头色
        const gradient = ctx.createLinearGradient(0, 0, 128, 0);
        gradient.addColorStop(0, '#8B5A2B');
        gradient.addColorStop(0.3, '#A0522D');
        gradient.addColorStop(0.6, '#8B4513');
        gradient.addColorStop(1, '#6B4423');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 128, 128);

        // 添加树皮纹理 - 垂直条纹
        const barkColors = ['#5D4037', '#4E342E', '#6D4C41', '#795548'];
        for (let x = 0; x < 128; x += 6) {
            const color = barkColors[Math.floor(Math.random() * barkColors.length)];
            ctx.fillStyle = color;
            const width = Math.random() * 4 + 2;
            const offset = Math.random() * 3;
            ctx.fillRect(x + offset, 0, width, 128);
        }

        // 添加树皮裂纹
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * 128;
            const startY = Math.random() * 40;
            ctx.beginPath();
            ctx.moveTo(x, startY);
            let y = startY;
            for (let j = 0; j < 8; j++) {
                y += Math.random() * 15 + 5;
                ctx.lineTo(x + (Math.random() - 0.5) * 8, y);
            }
            ctx.stroke();
        }

        // 添加高光
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        for (let i = 0; i < 40; i++) {
            const x = Math.random() * 128;
            const y = Math.random() * 128;
            ctx.fillRect(x, y, Math.random() * 4 + 1, Math.random() * 8 + 2);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        return texture;
    }

    createWoodTopTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 基础颜色
        ctx.fillStyle = '#8D6E63';
        ctx.fillRect(0, 0, 64, 64);

        // 添加年轮（同心圆）
        const centerX = 32;
        const centerY = 32;
        for (let radius = 5; radius < 30; radius += 5) {
            ctx.strokeStyle = '#6D4C41';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
            ctx.stroke();
        }

        // 添加纹理细节
        ctx.fillStyle = '#A1887F';
        for (let i = 0; i < 30; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 1 + 0.5;
            ctx.fillRect(x, y, size, size);
        }

        return new THREE.CanvasTexture(canvas);
    }

    createLeavesTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 基础绿色
        ctx.fillStyle = '#228B22';
        ctx.fillRect(0, 0, 64, 64);

        // 添加深绿色细节
        ctx.fillStyle = '#006400';
        for (let i = 0; i < 80; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 4 + 2;
            ctx.fillRect(x, y, size, size);
        }

        // 添加亮绿色细节
        ctx.fillStyle = '#32CD32';
        for (let i = 0; i < 60; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 3 + 1;
            ctx.fillRect(x, y, size, size);
        }

        return new THREE.CanvasTexture(canvas);
    }

    createBreadTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 基础面包色
        ctx.fillStyle = '#D2691E';
        ctx.fillRect(0, 0, 64, 64);

        // 添加面包纹理
        ctx.fillStyle = '#CD853F';
        for (let i = 0; i < 60; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 3 + 1;
            ctx.fillRect(x, y, size, size);
        }

        // 添加亮色细节
        ctx.fillStyle = '#F4A460';
        for (let i = 0; i < 40; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 2 + 1;
            ctx.fillRect(x, y, size, size);
        }

        return new THREE.CanvasTexture(canvas);
    }

    createAppleTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 基础红色
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(0, 0, 64, 64);

        // 添加苹果纹理
        ctx.fillStyle = '#DC143C';
        for (let i = 0; i < 50; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 4 + 2;
            ctx.fillRect(x, y, size, size);
        }

        // 添加亮色高光
        ctx.fillStyle = '#FF6347';
        for (let i = 0; i < 30; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 2 + 1;
            ctx.fillRect(x, y, size, size);
        }

        return new THREE.CanvasTexture(canvas);
    }

    // ========== 场景特有纹理 ==========
    createSandTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 基础沙色
        ctx.fillStyle = '#F4D03F';
        ctx.fillRect(0, 0, 64, 64);

        // 添加沙子纹理点
        ctx.fillStyle = '#E6C229';
        for (let i = 0; i < 150; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 2 + 0.5;
            ctx.fillRect(x, y, size, size);
        }

        // 亮色点
        ctx.fillStyle = '#FCF3CF';
        for (let i = 0; i < 80; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            ctx.fillRect(x, y, 1, 1);
        }

        return new THREE.CanvasTexture(canvas);
    }

    createWaterTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 水蓝色渐变
        const gradient = ctx.createLinearGradient(0, 0, 64, 64);
        gradient.addColorStop(0, '#00CED1');
        gradient.addColorStop(0.5, '#20B2AA');
        gradient.addColorStop(1, '#5F9EA0');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);

        // 波纹效果
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 8; i++) {
            ctx.beginPath();
            ctx.moveTo(0, i * 8 + Math.random() * 4);
            ctx.bezierCurveTo(16, i * 8 + 4, 48, i * 8 - 4, 64, i * 8 + Math.random() * 4);
            ctx.stroke();
        }

        return new THREE.CanvasTexture(canvas);
    }

    createSakuraLeavesTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 粉色基础
        ctx.fillStyle = '#FFB7C5';
        ctx.fillRect(0, 0, 64, 64);

        // 深粉色花瓣
        ctx.fillStyle = '#FF69B4';
        for (let i = 0; i < 60; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 4 + 2;
            ctx.fillRect(x, y, size, size);
        }

        // 白色高光
        ctx.fillStyle = '#FFF0F5';
        for (let i = 0; i < 40; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            ctx.fillRect(x, y, 2, 2);
        }

        return new THREE.CanvasTexture(canvas);
    }

    createSakuraWoodTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 深棕红色树干
        ctx.fillStyle = '#4A2728';
        ctx.fillRect(0, 0, 64, 64);

        // 木纹
        ctx.fillStyle = '#3D2021';
        for (let x = 0; x < 64; x += 10) {
            ctx.fillRect(x, 0, 2, 64);
        }

        // 纹理细节
        ctx.fillStyle = '#5E3A3B';
        for (let i = 0; i < 40; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            ctx.fillRect(x, y, 2, 4);
        }

        return new THREE.CanvasTexture(canvas);
    }

    createStonePathTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 灰色基础
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, 64, 64);

        // 石板缝隙
        ctx.strokeStyle = '#505050';
        ctx.lineWidth = 2;
        ctx.strokeRect(2, 2, 28, 28);
        ctx.strokeRect(34, 2, 28, 28);
        ctx.strokeRect(2, 34, 28, 28);
        ctx.strokeRect(34, 34, 28, 28);

        // 石板颜色变化
        ctx.fillStyle = '#909090';
        ctx.fillRect(4, 4, 24, 24);
        ctx.fillStyle = '#757575';
        ctx.fillRect(36, 4, 24, 24);
        ctx.fillStyle = '#858585';
        ctx.fillRect(4, 36, 24, 24);
        ctx.fillStyle = '#707070';
        ctx.fillRect(36, 36, 24, 24);

        return new THREE.CanvasTexture(canvas);
    }

    createCactusTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 绿色基础
        ctx.fillStyle = '#228B22';
        ctx.fillRect(0, 0, 64, 64);

        // 仙人掌刺
        ctx.fillStyle = '#006400';
        for (let y = 0; y < 64; y += 8) {
            for (let x = 0; x < 64; x += 8) {
                ctx.beginPath();
                ctx.arc(x + 4, y + 4, 1, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 亮色条纹
        ctx.fillStyle = '#32CD32';
        for (let x = 0; x < 64; x += 16) {
            ctx.fillRect(x + 6, 0, 4, 64);
        }

        return new THREE.CanvasTexture(canvas);
    }

    createPalmWoodTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 浅棕色椰子树干
        ctx.fillStyle = '#A0826D';
        ctx.fillRect(0, 0, 64, 64);

        // 树干环纹
        ctx.fillStyle = '#8B7355';
        for (let y = 0; y < 64; y += 8) {
            ctx.fillRect(0, y, 64, 3);
        }

        // 纹理
        ctx.fillStyle = '#C4A484';
        for (let i = 0; i < 50; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            ctx.fillRect(x, y, 2, 1);
        }

        return new THREE.CanvasTexture(canvas);
    }

    createPalmLeavesTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 深绿色基础
        ctx.fillStyle = '#006633';
        ctx.fillRect(0, 0, 64, 64);

        // 叶脉
        ctx.fillStyle = '#008040';
        for (let i = 0; i < 8; i++) {
            const startX = Math.random() * 64;
            ctx.fillRect(startX, 0, 2, 64);
        }

        // 亮色高光
        ctx.fillStyle = '#00A550';
        for (let i = 0; i < 60; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            ctx.fillRect(x, y, 3, 2);
        }

        return new THREE.CanvasTexture(canvas);
    }

    generateTerrain(width, depth, biomeType = 'forest') {
        console.log(`🌍 开始生成 ${width}x${depth} 的${biomeType}场景`);
        this.biomeType = biomeType;
        this.batchMode = true; // 开启批量模式

        // 根据场景类型选择生成方法
        switch (biomeType) {
            case 'desert':
                this.generateDesertTerrain(width, depth);
                break;
            case 'beach':
                this.generateBeachTerrain(width, depth);
                break;
            case 'sakura':
                this.generateSakuraTerrain(width, depth);
                break;
            default:
                this.generateForestTerrain(width, depth);
        }
        this.finalizeGeneration(); // 结束批量模式并生成InstancedMesh
        console.log(`✅ ${biomeType}场景生成完成！`);
    }

    // 提交批量生成的方块
    finalizeGeneration() {
        console.log('🏗️ 开始构建实例化世界...');
        const geometry = new THREE.BoxGeometry(1, 1, 1);

        for (const [type, data] of this.batchData.entries()) {
            if (data.matrices.length === 0) continue;

            const material = this.materials[type] || this.materials['dirt'];
            const mesh = new THREE.InstancedMesh(geometry, material, data.matrices.length);

            // 启用阴影
            mesh.castShadow = true;
            mesh.receiveShadow = true;

            // 填充矩阵和颜色
            const dummy = new THREE.Object3D();
            for (let i = 0; i < data.matrices.length; i++) {
                // 如果存的是 Matrix4 数组，直接 set
                // 这里我们存的是位置信息 {x,y,z} 来减少内存，现场计算矩阵
                const pos = data.positions[i];
                dummy.position.set(pos.x, pos.y, pos.z);
                dummy.updateMatrix();
                mesh.setMatrixAt(i, dummy.matrix);

                if (data.colors[i] !== null) {
                    mesh.setColorAt(i, new THREE.Color(data.colors[i]));
                }
            }

            mesh.instanceMatrix.needsUpdate = true;
            if (data.colors.some(c => c !== null)) mesh.instanceColor.needsUpdate = true;

            // 保存引用以便后续可能的交互（简化的）
            // 注意：为了支持 destroyBlock，我们需要反向映射
            // 我们已经在 createBlock 中更新了 worldGrid

            // 绑定类型信息到 Mesh，方便 Raycaster 识别
            mesh.userData.isWorldBlock = true;
            mesh.userData.blockType = type;

            this.scene.add(mesh);
            this.instancedMeshes.push(mesh);
        }

        this.batchMode = false;
        this.batchData.clear();
        console.log('✅ 世界构建完成！');
    }

    // 森林场景（默认）
    generateForestTerrain(width, depth) {
        // 开启批量模式
        // this.batchMode = true; // Moved to generateTerrain
        const baseHeight = 5;
        const noiseScale = 0.05;
        const heightVariation = 3;

        const heightMap = this.generateHeightMap(width, depth, baseHeight, noiseScale, heightVariation);

        // 已生成结构的位置列表，避免重叠
        const structures = [];

        for (let x = 0; x < width; x++) {
            for (let z = 0; z < depth; z++) {
                const terrainHeight = heightMap[x][z];

                for (let y = 0; y <= terrainHeight; y++) {
                    let blockType;
                    if (y === terrainHeight && y > 2) {
                        blockType = 'grass';
                    } else if (y >= terrainHeight - 2 && y > 0) {
                        blockType = 'dirt';
                    } else {
                        blockType = 'stone';
                    }
                    this.createBlock(x, y, z, blockType);
                }

                // 生成树木和食物
                if (terrainHeight > 3 && terrainHeight < 8) {
                    const rand = Math.random();
                    // 检查附近是否有结构
                    const nearStructure = structures.some(s => Math.abs(s.x - x) < 4 && Math.abs(s.z - z) < 4);

                    if (!nearStructure) {
                        // 降低树木密度 0.03 -> 0.015
                        if (rand < 0.015) {
                            this.generateTree(x, terrainHeight + 1, z);
                        } else if (rand < 0.04) {
                            const foodType = Math.random() < 0.5 ? 'bread' : 'apple';
                            this.createBlock(x, terrainHeight + 1, z, foodType);
                        }
                    }
                }
            }
        }

        // 随机生成房子 (数量增加: 15个)
        for (let i = 0; i < 15; i++) {
            const hx = Math.floor(Math.random() * (width - 10) + 5);
            const hz = Math.floor(Math.random() * (depth - 10) + 5);
            const hy = heightMap[hx][hz];
            this.generateHouse(hx, hy + 1, hz);
            structures.push({ x: hx, z: hz });
        }

        // 随机生成大石头 (数量增加: 20个)
        for (let i = 0; i < 20; i++) {
            const rx = Math.floor(Math.random() * (width - 6) + 3);
            const rz = Math.floor(Math.random() * (depth - 6) + 3);
            const ry = heightMap[rx][rz];
            this.generateBigRock(rx, ry + 1, rz);
        }

        // 生成巨型篝火 (在中心附近)
        const bfX = Math.floor(width / 2);
        const bfZ = Math.floor(depth / 2);
        const bfY = heightMap[bfX][bfZ];
        this.generateBonfire(bfX, bfY, bfZ);

        // 随机生成巨型动物 (老虎 x 5)
        for (let i = 0; i < 5; i++) {
            const tx = Math.floor(Math.random() * (width - 14) + 7);
            const tz = Math.floor(Math.random() * (depth - 14) + 7);
            if (!structures.some(s => Math.abs(s.x - tx) < 8 && Math.abs(s.z - tz) < 8)) {
                this.generateTiger(tx, heightMap[tx][tz] + 1, tz);
            }
        }

        // 随机生成巨型动物 (大象 x 5)
        for (let i = 0; i < 5; i++) {
            const ex = Math.floor(Math.random() * (width - 14) + 7);
            const ez = Math.floor(Math.random() * (depth - 14) + 7);
            if (!structures.some(s => Math.abs(s.x - ex) < 8 && Math.abs(s.z - ez) < 8)) {
                this.generateElephant(ex, heightMap[ex][ez] + 1, ez);
            }
        }
    }

    // 沙漠场景
    generateDesertTerrain(width, depth) {
        const baseHeight = 4;
        const noiseScale = 0.03;
        const heightVariation = 4; // 沙丘起伏更大

        const heightMap = this.generateHeightMap(width, depth, baseHeight, noiseScale, heightVariation);

        for (let x = 0; x < width; x++) {
            for (let z = 0; z < depth; z++) {
                const terrainHeight = heightMap[x][z];

                for (let y = 0; y <= terrainHeight; y++) {
                    let blockType;
                    if (y >= terrainHeight - 3) {
                        blockType = 'sand';
                    } else {
                        blockType = 'stone';
                    }
                    this.createBlock(x, y, z, blockType);
                }

                // 生成仙人掌（稀疏分布: 0.015 -> 0.005）
                if (terrainHeight > 3 && Math.random() < 0.005) {
                    this.generateCactus(x, terrainHeight + 1, z);
                }

                // 生成骷髅头装饰（更稀有）
                if (Math.random() < 0.002) {
                    this.createBlock(x, terrainHeight + 1, z, 'stone');
                }
            }
        }

        // 生成金字塔 (1座)
        const pyX = Math.floor(width / 2);
        const pyZ = Math.floor(depth / 2);
        const pyY = heightMap[pyX][pyZ];
        this.generatePyramid(pyX, pyY, pyZ);

        // 生成长颈鹿 (2只)
        for (let i = 0; i < 2; i++) {
            const gx = Math.floor(Math.random() * (width - 10) + 5);
            const gz = Math.floor(Math.random() * (depth - 10) + 5);
            if (Math.abs(gx - pyX) > 12 || Math.abs(gz - pyZ) > 12) {
                const gy = heightMap[gx][gz];
                this.generateGiraffe(gx, gy + 1, gz);
            }
        }

        // 生成篝火
        const bX = Math.floor(width / 3);
        const bZ = Math.floor(depth / 3);
        this.generateBonfire(bX, heightMap[bX][bZ], bZ);

        // 生成枯井 (5个)
        for (let i = 0; i < 5; i++) {
            const wx = Math.floor(Math.random() * (width - 10) + 5);
            const wz = Math.floor(Math.random() * (depth - 10) + 5);
            if (Math.abs(wx - pyX) > 10 || Math.abs(wz - pyZ) > 10) {
                const wy = heightMap[wx][wz];
                this.generateWell(wx, wy, wz);
            }
        }

        // 生成巨型骆驼雕像 (三棵树高)
        const camelX = Math.floor(width * 0.25);
        const camelZ = Math.floor(depth * 0.75);
        this.generateGiantCamel(camelX, heightMap[camelX][camelZ] + 1, camelZ);

        // 生成巨型老鹰雕像 (三棵树高)
        const eagleX = Math.floor(width * 0.75);
        const eagleZ = Math.floor(depth * 0.25);
        this.generateGiantEagle(eagleX, heightMap[eagleX][eagleZ] + 1, eagleZ);
    }

    // 沙滩场景
    generateBeachTerrain(width, depth) {
        const baseHeight = 3;
        const noiseScale = 0.04;
        const heightVariation = 2; // 平缓

        const heightMap = this.generateHeightMap(width, depth, baseHeight, noiseScale, heightVariation);

        for (let x = 0; x < width; x++) {
            for (let z = 0; z < depth; z++) {
                const terrainHeight = heightMap[x][z];

                for (let y = 0; y <= terrainHeight; y++) {
                    let blockType;
                    // 海平面以下是水
                    /*
                    if (y < 2) {
                        // 这里的逻辑有点问题，因为createBlock是创建实体方块
                        // 我们应该先生成地形，然后再填充水
                    }
                    */

                    if (y >= terrainHeight - 2) {
                        blockType = 'sand';
                    } else {
                        blockType = 'stone';
                    }
                    this.createBlock(x, y, z, blockType);
                }

                // 生成棕榈树 (密度适中: 0.012)
                if (terrainHeight >= 3 && Math.random() < 0.012) {
                    this.generatePalmTree(x, terrainHeight + 1, z);
                }

                // 生贝壳/小石子
                if (terrainHeight >= 3 && Math.random() < 0.02) {
                    this.createBlock(x, terrainHeight + 1, z, 'stone');
                }
            }
        }

        // 添加水面 (统一高度)
        const waterLevel = 2;
        for (let x = 0; x < width; x++) {
            for (let z = 0; z < depth; z++) {
                if (heightMap[x][z] <= waterLevel) {
                    // 在地形上方直到水位线填充水
                    for (let wy = heightMap[x][z] + 1; wy <= waterLevel; wy++) {
                        this.createBlock(x, wy, z, 'water');
                    }
                }
            }
        }

        // 生成沙堡 (数量大幅增加: 30个)
        for (let i = 0; i < 30; i++) {
            const sx = Math.floor(Math.random() * (width - 10) + 5);
            const sz = Math.floor(Math.random() * (depth - 10) + 5);
            const sy = heightMap[sx][sz];
            if (sy > waterLevel) { // 必须在水面以上
                this.generateSandcastle(sx, sy + 1, sz);
            }
        }

        // 生成恐龙 (数量增加: 随机5只)
        for (let i = 0; i < 5; i++) {
            const dx = Math.floor(Math.random() * (width - 20) + 10);
            const dz = Math.floor(Math.random() * (depth - 20) + 10);
            if (heightMap[dx][dz] > waterLevel) {
                this.generateDino(dx, heightMap[dx][dz] + 1, dz);
            }
        }

        // 生成篝火
        if (heightMap[20][20] > waterLevel) {
            this.generateBonfire(20, heightMap[20][20], 20);
        }

        // 生成巨型海洋生物 (共5个，随机分布)
        for (let i = 0; i < 5; i++) {
            // 随机选择位置，偏向深海区域
            const mx = Math.floor(Math.random() * (width - 40) + 20);
            const mz = Math.floor(Math.random() * (depth - 40) + 20);

            // 确保在水面以上生成 (稍微浮出水面)
            const my = Math.max(waterLevel, heightMap[mx][mz]);

            // 随机选择生物类型
            if (Math.random() < 0.5) {
                this.generateGiantSeaTurtle(mx, my + 1, mz);
            } else {
                this.generateGiantWhale(mx, my + 1, mz);
            }
        }

        // 生成优化后的山体瀑布 (五棵树高，在角落)
        this.generateMountainWaterfall(width - 35, 0, depth - 35, heightMap);
    }

    // 樱花街道场景
    generateSakuraTerrain(width, depth) {
        const baseHeight = 5;

        for (let x = 0; x < width; x++) {
            for (let z = 0; z < depth; z++) {
                const terrainHeight = baseHeight;

                // 生成地面
                for (let y = 0; y <= terrainHeight; y++) {
                    let blockType;

                    // 街道中间是石板路
                    const isPath = (z >= depth / 2 - 3 && z <= depth / 2 + 3);

                    if (y === terrainHeight) {
                        blockType = isPath ? 'stonePath' : 'grass';
                    } else if (y >= terrainHeight - 2) {
                        blockType = 'dirt';
                    } else {
                        blockType = 'stone';
                    }
                    this.createBlock(x, y, z, blockType);
                }

                // 樱花树分布优化：全图随机散落，避开中央大道
                // 街道范围：z 在 depth/2 +/- 4 之间
                const isPath = (z >= depth / 2 - 4 && z <= depth / 2 + 4);

                if (!isPath) {
                    // 非道路区域随机生成樱花树，概率再次大幅降低 (0.005 -> 0.002)
                    if (Math.random() < 0.002) {
                        this.generateSakuraTree(x, terrainHeight + 1, z);
                    }
                    // 偶尔生成石灯笼
                    if (Math.random() < 0.005) {
                        this.generateLantern(x, terrainHeight + 1, z);
                    }
                }

                // 随机掉落的花瓣
                if (Math.random() < 0.02) {
                    const petalHeight = terrainHeight + 1 + Math.floor(Math.random() * 3);
                    this.createBlock(x, petalHeight, z, 'sakuraLeaves');
                }
            }
        }

        // 生成鸟居 (入口和出口)
        // 注意：这里需要heightMap，但generateSakuraTerrain没有生成，需要修正
        // 暂时用baseHeight代替，实际应用中应传入或生成heightMap
        const centerY = baseHeight; // 修正：这里应该用实际地形高度
        this.generateTorii(Math.floor(width / 2), centerY + 1, 5); // 入口
        this.generateTorii(Math.floor(width / 2), centerY + 1, depth - 5); // 出口

        // 生成石灯笼 (沿路分布)
        for (let z = 10; z < depth - 10; z += 10) {
            const lx = Math.floor(width / 2) - 3;
            const rx = Math.floor(width / 2) + 3;
            const ly = baseHeight; // 修正：这里应该用实际地形高度
            const ry = baseHeight; // 修正：这里应该用实际地形高度

            this.generateLantern(lx, ly + 1, z);
            this.generateLantern(rx, ry + 1, z);
        }

        // 生成巨型熊猫雕像 (空地中心)
        const bigPandaX = Math.floor(width / 2) + 15;
        const bigPandaZ = Math.floor(depth / 2);
        this.generateGiantPandaStatue(bigPandaX, baseHeight + 1, bigPandaZ);

        // 另一只巨型熊猫在对角
        this.generateGiantPandaStatue(Math.floor(width / 4), baseHeight + 1, Math.floor(depth / 4));

        // 生成小熊猫 (5只)
        for (let i = 0; i < 5; i++) {
            const px = Math.floor(Math.random() * (width - 10) + 5);
            const pz = Math.floor(Math.random() * (depth - 10) + 5);
            // 避开道路和巨型熊猫
            if ((pz < depth / 2 - 5 || pz > depth / 2 + 5) && Math.abs(px - bigPandaX) > 12) {
                this.generatePanda(px, baseHeight + 1, pz);
            }
        }

        // 生成篝火 (多个)
        this.generateBonfire(15, baseHeight, 15);
        this.generateBonfire(width - 20, baseHeight, depth - 20);
    }

    // 生成巨型熊猫雕像 (三棵树高 ~18格)
    generateGiantPandaStatue(x, y, z) {
        const whiteColor = 0xFFFFFF;
        const blackColor = 0x222222;
        const scale = 2; // 放大2倍

        // 1. 身体 (坐姿，放大)
        for (let dy = 0; dy < 10; dy++) {
            for (let dx = -5; dx <= 5; dx++) {
                for (let dz = -5; dz <= 5; dz++) {
                    if (dx * dx / 25 + dy * dy / 100 + dz * dz / 25 < 1.0) {
                        this.createBlock(x + dx, y + dy, z + dz, 'colored', whiteColor);
                    }
                }
            }
        }

        // 2. 后腿 (黑色)
        this.createVoxelBox(x - 6, y, z + 3, 4, 4, 5, 'colored', blackColor);
        this.createVoxelBox(x + 3, y, z + 3, 4, 4, 5, 'colored', blackColor);

        // 3. 前腿/手臂 (黑色)
        this.createVoxelBox(x - 6, y + 4, z - 4, 4, 5, 4, 'colored', blackColor);
        this.createVoxelBox(x + 3, y + 4, z - 4, 4, 5, 4, 'colored', blackColor);

        // 4. 头部 (大圆头)
        const headY = y + 10;
        for (let dy = 0; dy < 8; dy++) {
            for (let dx = -5; dx <= 5; dx++) {
                for (let dz = -4; dz <= 4; dz++) {
                    if (dx * dx + dy * dy + dz * dz < 30) {
                        this.createBlock(x + dx, headY + dy, z + dz, 'colored', whiteColor);
                    }
                }
            }
        }

        // 5. 耳朵 (黑色圆弧)
        this.createVoxelBox(x - 5, headY + 5, z - 1, 3, 3, 2, 'colored', blackColor);
        this.createVoxelBox(x + 3, headY + 5, z - 1, 3, 3, 2, 'colored', blackColor);

        // 6. 黑眼圈
        this.createVoxelBox(x - 3, headY + 2, z - 4, 2, 3, 1, 'colored', blackColor);
        this.createVoxelBox(x + 2, headY + 2, z - 4, 2, 3, 1, 'colored', blackColor);

        // 7. 鼻子
        this.createBlock(x, headY + 1, z - 4, 'colored', blackColor);
        this.createBlock(x, headY, z - 4, 'colored', blackColor);
    }

    // 生成简易房子
    generateHouse(x, y, z) {
        const w = 5;
        const d = 5;
        const h = 4;

        // 生成地基（向下延伸防止浮空）
        for (let i = 0; i < w; i++) {
            for (let k = 0; k < d; k++) {
                for (let dy = 0; dy > -3; dy--) {
                    if (!this.worldGrid[`${x + i - 2},${y + dy - 1},${z + k - 2}`]) {
                        this.createBlock(x + i - 2, y + dy - 1, z + k - 2, 'stone');
                    }
                }
            }
        }

        // 墙壁
        for (let i = 0; i < w; i++) {
            for (let j = 0; j < h; j++) {
                for (let k = 0; k < d; k++) {
                    // 边界处生成墙壁
                    if (i === 0 || i === w - 1 || k === 0 || k === d - 1) {
                        // 门 (正面中间)
                        if (k === 0 && i === 2 && j < 2) continue;
                        // 窗户 (两侧)
                        if (j === 1 && (i === 0 || i === w - 1) && k === 2) continue;

                        let blockType = 'wood'; // 墙壁材质
                        if (j === 0) blockType = 'stone'; // 地基圈

                        this.createBlock(x + i - 2, y + j, z + k - 2, blockType);
                    }
                }
            }
        }

        // 屋顶 (金字塔形)
        for (let l = 0; l <= 2; l++) {
            for (let i = -1 + l; i <= w - l; i++) {
                for (let k = -1 + l; k <= d - l; k++) {
                    this.createBlock(x + i - 2, y + h + l, z + k - 2, 'wood');
                }
            }
        }

        // 内部地板
        for (let i = 1; i < w - 1; i++) {
            for (let k = 1; k < d - 1; k++) {
                this.createBlock(x + i - 2, y - 1, z + k - 2, 'wood');
            }
        }
    }

    // 生成大石头/假山
    generateBigRock(x, y, z) {
        const radius = Math.floor(Math.random() * 2) + 2; // 半径 2-3

        for (let i = -radius; i <= radius; i++) {
            for (let j = 0; j <= radius; j++) {
                for (let k = -radius; k <= radius; k++) {
                    // 简单的球体距离判断，加一点随机噪点
                    if (Math.sqrt(i * i + j * j + k * k) <= radius + (Math.random() * 0.5)) {
                        this.createBlock(x + i, y + j, z + k, 'stone');
                    }
                }
            }
        }
    }

    // 生成金字塔
    generatePyramid(x, y, z) {
        const size = 9; // 底部大小 (奇数)
        const height = Math.floor(size / 2) + 1;

        for (let l = 0; l < height; l++) {
            const currentSize = size - l * 2;
            const start = -Math.floor(currentSize / 2);
            const end = Math.floor(currentSize / 2);

            for (let i = start; i <= end; i++) {
                for (let k = start; k <= end; k++) {
                    // 空心金字塔？可以是实心的
                    this.createBlock(x + i, y + l, z + k, 'sand');
                }
            }
        }
        // 顶部装饰
        this.createBlock(x, y + height, z, 'stone');
    }

    // 生成枯井
    generateWell(x, y, z) {
        // 井壁
        for (let i = -1; i <= 1; i++) {
            for (let k = -1; k <= 1; k++) {
                if (i === 0 && k === 0) {
                    this.createBlock(x, y - 1, z, 'water'); // 底部一点水
                    continue;
                }
                this.createBlock(x + i, y, z + k, 'stone');
                this.createBlock(x + i, y + 1, z + k, 'stone');
            }
        }
        // 支架
        this.createBlock(x - 1, y + 2, z, 'wood');
        this.createBlock(x + 1, y + 2, z, 'wood');
        this.createBlock(x - 1, y + 3, z, 'wood');
        this.createBlock(x + 1, y + 3, z, 'wood');
        // 顶盖
        for (let i = -1; i <= 1; i++) this.createBlock(x + i, y + 3, z, 'wood');
    }

    // 生成沙堡
    generateSandcastle(x, y, z) {
        // 主塔
        this.createBlock(x, y, z, 'sand');
        this.createBlock(x, y + 1, z, 'sand');
        // 四周城墙
        this.createBlock(x + 1, y, z, 'sand');
        this.createBlock(x - 1, y, z, 'sand');
        this.createBlock(x, y, z + 1, 'sand');
        this.createBlock(x, y, z - 1, 'sand');
        // 小旗子
        this.createBlock(x, y + 2, z, 'wood'); // 用wood代替stick
    }

    // 生成鸟居 (红色木头 -> sakuraWood替代)
    generateTorii(x, y, z) {
        // 左右柱子
        for (let j = 0; j < 4; j++) {
            this.createBlock(x - 2, y + j, z, 'sakuraWood');
            this.createBlock(x + 2, y + j, z, 'sakuraWood');
        }
        // 两个横梁
        for (let i = -3; i <= 3; i++) {
            this.createBlock(x + i, y + 3, z, 'sakuraWood'); // 下横梁
            this.createBlock(x + i, y + 4, z, 'sakuraWood'); // 上横梁
        }
        // 中间牌匾
        this.createBlock(x, y + 3, z, 'wood'); // 修正y坐标，避免浮空
    }

    // 生成石灯笼
    generateLantern(x, y, z) {
        this.createBlock(x, y, z, 'stone'); // 基座
        this.createBlock(x, y + 1, z, 'stone'); // 灯柱
        this.createBlock(x, y + 2, z, 'stone'); // 灯室（发光？）
        // 灯盖 (四周)
        this.createBlock(x + 1, y + 2, z, 'stonePath');
        this.createBlock(x - 1, y + 2, z, 'stonePath');
        this.createBlock(x, y + 2, z + 1, 'stonePath');
        this.createBlock(x, y + 2, z - 1, 'stonePath');
    }

    // 高度图生成辅助方法
    generateHeightMap(width, depth, baseHeight, noiseScale, heightVariation) {
        const heightMap = [];
        for (let x = 0; x < width; x++) {
            heightMap[x] = [];
            for (let z = 0; z < depth; z++) {
                let height = 0;
                height += Math.sin(x * noiseScale * Math.PI) * heightVariation * 0.3;
                height += Math.sin(z * noiseScale * Math.PI) * heightVariation * 0.3;
                height += Math.sin((x + z) * noiseScale * Math.PI * 0.5) * heightVariation * 0.2;
                height += (Math.random() - 0.5) * 0.5;
                heightMap[x][z] = Math.max(1, Math.floor(height + baseHeight));
            }
        }

        // 平滑处理
        for (let pass = 0; pass < 2; pass++) {
            for (let x = 1; x < width - 1; x++) {
                for (let z = 1; z < depth - 1; z++) {
                    const neighbors = [
                        heightMap[x - 1][z], heightMap[x + 1][z],
                        heightMap[x][z - 1], heightMap[x][z + 1],
                        heightMap[x][z]
                    ];
                    heightMap[x][z] = Math.floor(neighbors.reduce((a, b) => a + b) / neighbors.length);
                }
            }
        }

        return heightMap;
    }

    // 生成仙人掌
    generateCactus(x, y, z) {
        const height = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < height; i++) {
            this.createBlock(x, y + i, z, 'cactus');
        }
        // 仙人掌手臂
        if (height >= 3 && Math.random() < 0.5) {
            const armY = y + Math.floor(height / 2);
            const armDir = Math.random() < 0.5 ? 1 : -1;
            this.createBlock(x + armDir, armY, z, 'cactus');
            this.createBlock(x + armDir, armY + 1, z, 'cactus');
        }
    }

    // 生成巨型篝火
    generateBonfire(x, y, z) {
        // 底部石头圈
        for (let i = -2; i <= 2; i++) {
            for (let k = -2; k <= 2; k++) {
                if (Math.abs(i) === 2 || Math.abs(k) === 2) {
                    this.createBlock(x + i, y, z + k, 'stone');
                } else {
                    this.createBlock(x + i, y, z + k, 'dirt'); // 内部土地
                }
            }
        }
        // 木材堆
        this.createBlock(x, y, z, 'wood');
        this.createBlock(x + 1, y + 1, z, 'wood');
        this.createBlock(x - 1, y + 1, z, 'wood');
        this.createBlock(x, y + 1, z + 1, 'wood');
        this.createBlock(x, y + 1, z - 1, 'wood');

        // 火焰
        this.createBlock(x, y + 1, z, 'fire');
        this.createBlock(x, y + 2, z, 'fire');
        this.createBlock(x + 1, y + 1, z + 1, 'fire');
        this.createBlock(x - 1, y + 1, z - 1, 'fire');

        // 添加真实光源
        const light = new THREE.PointLight(0xFF6600, 2, 40);
        light.position.set(x, y + 4, z);
        light.castShadow = true;
        // 优化阴影
        light.shadow.mapSize.width = 512;
        light.shadow.mapSize.height = 512;
        light.shadow.camera.near = 0.5;
        light.shadow.camera.far = 50;
        this.scene.add(light);
    }

    // 生成大象
    generateElephant(x, y, z) {
        const grey = 0x808090;
        const white = 0xffffff;

        // 腿 (四条)
        // 左前
        this.createVoxelBox(x - 2, y, z - 2, 2, 3, 2, 'colored', grey);
        // 右前
        this.createVoxelBox(x + 2, y, z - 2, 2, 3, 2, 'colored', grey);
        // 左后
        this.createVoxelBox(x - 2, y, z + 3, 2, 3, 2, 'colored', grey);
        // 右后
        this.createVoxelBox(x + 2, y, z + 3, 2, 3, 2, 'colored', grey);

        // 身体
        this.createVoxelBox(x - 3, y + 3, z - 3, 7, 5, 9, 'colored', grey);

        // 头
        this.createVoxelBox(x - 2, y + 5, z - 6, 5, 5, 4, 'colored', grey);

        // 鼻子
        this.createVoxelBox(x - 0.5, y + 3, z - 8, 2, 4, 2, 'colored', grey); // 向下垂

        // 耳朵 (薄片)
        this.createVoxelBox(x - 4, y + 6, z - 5, 1, 3, 2, 'colored', grey); // 左耳
        this.createVoxelBox(x + 4, y + 6, z - 5, 1, 3, 2, 'colored', grey); // 右耳

        // 牙
        this.createVoxelBox(x - 1, y + 4, z - 7, 1, 2, 1, 'colored', white);
        this.createVoxelBox(x + 1, y + 4, z - 7, 1, 2, 1, 'colored', white);
    }

    // 生成老虎
    generateTiger(x, y, z) {
        const orange = 0xFF8800;
        const black = 0x111111;
        const white = 0xffffff;

        // 腿
        this.createVoxelBox(x - 1, y, z - 2, 1, 2, 1, 'colored', orange);
        this.createVoxelBox(x + 1, y, z - 2, 1, 2, 1, 'colored', orange);
        this.createVoxelBox(x - 1, y, z + 2, 1, 2, 1, 'colored', orange);
        this.createVoxelBox(x + 1, y, z + 2, 1, 2, 1, 'colored', orange);

        // 身体
        this.createVoxelBox(x - 1.5, y + 2, z - 3, 4, 3, 6, 'colored', orange);
        // 条纹 (简单替换几个方块)
        this.createBlock(x, y + 4, z, 'colored', black);
        this.createBlock(x - 1, y + 3, z - 1, 'colored', black);
        this.createBlock(x + 1, y + 3, z + 1, 'colored', black);

        // 头
        this.createVoxelBox(x - 1, y + 3, z - 5, 3, 3, 3, 'colored', orange);
        this.createBlock(x, y + 4, z - 5, 'colored', black); // 王

        // 尾巴
        this.createVoxelBox(x, y + 3, z + 3, 1, 1, 4, 'colored', orange);
        this.createBlock(x, y + 3, z + 6, 'colored', black);
    }

    // 生成长颈鹿
    generateGiraffe(x, y, z) {
        const yellow = 0xFFDD00;
        const brown = 0x8B4513;

        // 腿 (细长)
        this.createVoxelBox(x - 1, y, z - 1, 1, 4, 1, 'colored', yellow);
        this.createVoxelBox(x + 1, y, z - 1, 1, 4, 1, 'colored', yellow);
        this.createVoxelBox(x - 1, y, z + 1, 1, 4, 1, 'colored', yellow);
        this.createVoxelBox(x + 1, y, z + 1, 1, 4, 1, 'colored', yellow);

        // 身体 (短)
        this.createVoxelBox(x - 1, y + 4, z - 2, 3, 3, 4, 'colored', yellow);
        // 斑点
        this.createBlock(x, y + 5, z, 'colored', brown);

        // 脖子 (长)
        this.createVoxelBox(x, y + 6, z - 1, 1, 6, 1, 'colored', yellow);

        // 头
        this.createVoxelBox(x, y + 12, z - 1.5, 2, 2, 2, 'colored', yellow);
    }

    // 生成熊猫
    generatePanda(x, y, z) {
        const white = 0xffffff;
        const black = 0x111111;

        // 腿
        this.createVoxelBox(x - 1, y, z, 1, 2, 1, 'colored', black);
        this.createVoxelBox(x + 1, y, z, 1, 2, 1, 'colored', black);

        // 身体
        this.createVoxelBox(x - 1.5, y + 2, z - 0.5, 4, 4, 3, 'colored', white);
        // 上肢黑
        this.createBlock(x - 1, y + 4, z + 0.5, 'colored', black);
        this.createBlock(x + 2, y + 4, z + 0.5, 'colored', black);

        // 头
        this.createVoxelBox(x - 1, y + 6, z - 0.5, 3, 3, 3, 'colored', white);

        // 耳朵眼圈
        this.createBlock(x - 0.5, y + 7, z - 0.6, 'colored', black); // 眼
        this.createBlock(x + 1.5, y + 7, z - 0.6, 'colored', black); // 眼
        this.createBlock(x - 1, y + 9, z, 'colored', black); // 耳
        this.createBlock(x + 2, y + 9, z, 'colored', black); // 耳
    }

    // 生成恐龙
    generateDino(x, y, z) {
        const green = 0x228B22;
        const red = 0xAA0000; // 背棘

        // 腿
        this.createVoxelBox(x - 1, y, z, 1, 3, 2, 'colored', green);
        this.createVoxelBox(x + 2, y, z, 1, 3, 2, 'colored', green);

        // 身体
        this.createVoxelBox(x - 1, y + 3, z - 2, 4, 4, 6, 'colored', green);

        // 尾巴
        this.createVoxelBox(x, y + 2, z + 4, 2, 2, 4, 'colored', green);

        // 头颈
        this.createVoxelBox(x, y + 5, z - 4, 2, 3, 2, 'colored', green); // 颈
        this.createVoxelBox(x, y + 7, z - 5, 3, 3, 4, 'colored', green); // 头

        // 背棘
        for (let k = -2; k < 4; k += 2) {
            this.createBlock(x + 1, y + 7, z + k, 'colored', red);
        }
    }

    // 辅助生成盒子的方法
    createVoxelBox(x, y, z, w, h, d, type, color) {
        const startX = Math.round(x);
        const startY = Math.round(y);
        const startZ = Math.round(z);

        for (let i = 0; i < w; i++) {
            for (let j = 0; j < h; j++) {
                for (let k = 0; k < d; k++) {
                    this.createBlock(startX + i, startY + j, startZ + k, type, color);
                }
            }
        }
    }

    // 生成棕榈树
    generatePalmTree(x, y, z) {
        const trunkHeight = 5 + Math.floor(Math.random() * 3);

        // 树干
        for (let i = 0; i < trunkHeight; i++) {
            this.createBlock(x, y + i, z, 'palmWood');
        }

        // 棕榈叶（扇形展开）
        const topY = y + trunkHeight;
        const leafOffsets = [
            [2, 0, 0], [-2, 0, 0], [0, 0, 2], [0, 0, -2],
            [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
            [1, -1, 2], [-1, -1, 2], [1, -1, -2], [-1, -1, -2],
            [2, -1, 1], [-2, -1, 1], [2, -1, -1], [-2, -1, -1]
        ];
        leafOffsets.forEach(offset => {
            this.createBlock(x + offset[0], topY + offset[1], z + offset[2], 'palmLeaves');
        });
    }

    // 生成樱花树
    generateSakuraTree(x, y, z) {
        const trunkHeight = 4 + Math.floor(Math.random() * 2);

        // 深色树干
        for (let i = 0; i < trunkHeight; i++) {
            this.createBlock(x, y + i, z, 'sakuraWood');
        }

        // 粉色樱花树冠（更大更饱满）
        const leavesY = y + trunkHeight;
        for (let dx = -3; dx <= 3; dx++) {
            for (let dy = -1; dy <= 3; dy++) {
                for (let dz = -3; dz <= 3; dz++) {
                    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
                    if (distance <= 3.5 && Math.random() < 0.75) {
                        const key = `${x + dx},${leavesY + dy},${z + dz}`;
                        if (!this.worldGrid[key]) {
                            this.createBlock(x + dx, leavesY + dy, z + dz, 'sakuraLeaves');
                        }
                    }
                }
            }
        }
    }

    // 简化的柏林噪声算法
    getTerrainHeight(x, z, scale) {
        // 使用多层正弦波模拟噪声
        let height = 0;
        height += Math.sin(x * 2) * 2;
        height += Math.sin(z * 2) * 2;
        height += Math.sin(x * 4 + z * 4) * 1;
        height += Math.sin(x * 8 - z * 6) * 0.5;
        height += Math.random() * 2 - 1; // 添加随机性

        return Math.max(1, Math.floor(height + scale / 2));
    }

    // 生成树木
    generateTree(x, y, z) {
        const trunkHeight = 4 + Math.floor(Math.random() * 2); // 4-5格高

        // 生成树干
        for (let i = 0; i < trunkHeight; i++) {
            this.createBlock(x, y + i, z, 'wood');
        }

        // 生成树冠（简单的球形）
        const leavesY = y + trunkHeight;
        const leavesRadius = 2;

        for (let dx = -leavesRadius; dx <= leavesRadius; dx++) {
            for (let dy = -1; dy <= 2; dy++) {
                for (let dz = -leavesRadius; dz <= leavesRadius; dz++) {
                    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
                    if (distance <= leavesRadius && Math.random() < 0.8) {
                        const leafX = x + dx;
                        const leafY = leavesY + dy;
                        const leafZ = z + dz;

                        // 检查位置是否空闲
                        const key = `${leafX},${leafY},${leafZ}`;
                        if (!this.worldGrid[key]) {
                            this.createBlock(leafX, leafY, leafZ, 'leaves');
                        }
                    }
                }
            }
        }
    }

    createBlock(x, y, z, type = 'grass', color = null) {
        // 记录位置 key
        const key = `${x},${y},${z}`;

        // 1. 批量模式：用于地形初始化
        // ----------------------------------------------------
        if (this.batchMode) {
            // 获取或初始化该类型的批量数据
            if (!this.batchData.has(type)) {
                this.batchData.set(type, {
                    matrices: [],
                    colors: [],
                    positions: []
                });
            }
            const data = this.batchData.get(type);

            // 存储位置信息 (不直接存矩阵以节省内存，Finalize时再计算)
            data.positions.push({ x, y, z });
            // 占位矩阵 (Finalize时不使用这个，而是重新计算)
            data.matrices.push(new THREE.Matrix4());

            // 处理颜色
            let colorVal = null;
            if (color !== null) {
                colorVal = color;
            } else if (type === 'leaves') {
                // 树叶颜色随机化
                const g = Math.floor(Math.random() * 50) + 100;
                colorVal = (0x220000 | (g << 8) | 0x22);
            }
            data.colors.push(colorVal);

            // 在逻辑网格中记录，用于碰撞检测和交互
            // 注意：此时没有Mesh对象
            this.worldGrid[key] = {
                type: type,
                x: x, y: y, z: z,
                isInstance: true,
                instanceId: data.matrices.length - 1 // 记录索引
            };

            return; // 批量模式下不返回对象
        }

        // 2. 运行时模式：玩家放置或动态生成的方块
        // ----------------------------------------------------
        const geometry = new THREE.BoxGeometry(1, 1, 1);
        let material;

        // 特殊方块材质处理
        if (color && type === 'colored') {
            material = this.materials['colored'].clone();
            material.color.set(color);
        } else if (type === 'fire') {
            material = this.materials['fire'];
        } else {
            material = this.materials[type];
            if (!material) material = this.materials['dirt']; // Fallback
        }

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // 绑定元数据
        mesh.userData.isWorldBlock = true;
        mesh.userData.blockType = type;

        this.scene.add(mesh);

        // 存入网格
        // 运行时放置的方块直接存 Mesh
        this.worldGrid[key] = mesh;

        return mesh;
    }

    // 生成巨型骆驼雕像 (三棵树高 ~18格)
    generateGiantCamel(x, y, z) {
        const bodyColor = 0xC19A6B; // 驼色
        const darkColor = 0x8B7355; // 深棕

        // 身体 (椭圆形)
        for (let dy = 6; dy < 14; dy++) {
            for (let dx = -4; dx <= 4; dx++) {
                for (let dz = -8; dz <= 8; dz++) {
                    if (dx * dx / 16 + (dy - 10) * (dy - 10) / 16 + dz * dz / 64 < 1.0) {
                        this.createBlock(x + dx, y + dy, z + dz, 'colored', bodyColor);
                    }
                }
            }
        }

        // 驼峰 (两个)
        this.createVoxelBox(x - 2, y + 14, z - 3, 4, 4, 3, 'colored', bodyColor);
        this.createVoxelBox(x - 2, y + 14, z + 1, 4, 4, 3, 'colored', bodyColor);

        // 四条腿
        this.createVoxelBox(x - 3, y, z - 6, 2, 6, 2, 'colored', bodyColor);
        this.createVoxelBox(x + 2, y, z - 6, 2, 6, 2, 'colored', bodyColor);
        this.createVoxelBox(x - 3, y, z + 5, 2, 6, 2, 'colored', bodyColor);
        this.createVoxelBox(x + 2, y, z + 5, 2, 6, 2, 'colored', bodyColor);

        // 脖子
        for (let dy = 14; dy < 22; dy++) {
            this.createVoxelBox(x - 1, y + dy, z - 10, 2, 1, 3, 'colored', bodyColor);
        }

        // 头部
        this.createVoxelBox(x - 2, y + 20, z - 14, 4, 4, 5, 'colored', bodyColor);
        // 眼睛
        this.createBlock(x - 2, y + 22, z - 14, 'colored', 0x000000);
        this.createBlock(x + 2, y + 22, z - 14, 'colored', 0x000000);
    }

    // 生成巨型老鹰雕像 (三棵树高 ~18格)
    generateGiantEagle(x, y, z) {
        const bodyColor = 0x4A3728; // 深棕
        const headColor = 0xFFFFFF; // 白头
        const beakColor = 0xFFD700; // 金色喙

        // 身体
        for (let dy = 0; dy < 8; dy++) {
            for (let dx = -3; dx <= 3; dx++) {
                for (let dz = -5; dz <= 5; dz++) {
                    if (dx * dx / 9 + dz * dz / 25 < 1.0) {
                        this.createBlock(x + dx, y + dy, z + dz, 'colored', bodyColor);
                    }
                }
            }
        }

        // 翅膀 (展开)
        for (let wing = -1; wing <= 1; wing += 2) {
            for (let dx = 4; dx <= 12; dx++) {
                const wingWidth = Math.max(1, 6 - Math.floor(dx / 2));
                for (let dz = -wingWidth; dz <= wingWidth; dz++) {
                    this.createBlock(x + wing * dx, y + 6, z + dz, 'colored', bodyColor);
                    if (dx < 10) this.createBlock(x + wing * dx, y + 7, z + dz, 'colored', bodyColor);
                }
            }
        }

        // 脖子和头
        for (let dy = 8; dy < 14; dy++) {
            this.createVoxelBox(x - 1, y + dy, z - 6, 2, 1, 2, 'colored', headColor);
        }

        // 头部 (白色)
        this.createVoxelBox(x - 2, y + 14, z - 8, 4, 4, 4, 'colored', headColor);

        // 喙
        this.createVoxelBox(x - 1, y + 15, z - 11, 2, 2, 3, 'colored', beakColor);

        // 眼睛
        this.createBlock(x - 2, y + 16, z - 8, 'colored', 0x000000);
        this.createBlock(x + 2, y + 16, z - 8, 'colored', 0x000000);

        // 尾巴
        for (let dz = 6; dz < 12; dz++) {
            this.createVoxelBox(x - 2, y + 3, z + dz, 4, 2, 1, 'colored', bodyColor);
        }
    }

    // 生成巨型海龟雕像 (三棵树高 ~18格)
    generateGiantSeaTurtle(x, y, z) {
        const shellColor = 0x2E8B57; // 海绿色
        const shellDark = 0x006400; // 深绿
        const skinColor = 0x90EE90; // 浅绿

        // 龟壳 (半球形)
        for (let dy = 0; dy < 8; dy++) {
            const radius = 8 - dy * 0.5;
            for (let dx = -8; dx <= 8; dx++) {
                for (let dz = -10; dz <= 10; dz++) {
                    if (dx * dx / (radius * radius) + dz * dz / (radius * radius * 1.5) < 1.0) {
                        const color = ((dx + dz) % 3 === 0) ? shellDark : shellColor;
                        this.createBlock(x + dx, y + dy + 4, z + dz, 'colored', color);
                    }
                }
            }
        }

        // 腹部
        for (let dx = -6; dx <= 6; dx++) {
            for (let dz = -8; dz <= 8; dz++) {
                if (dx * dx / 36 + dz * dz / 64 < 1.0) {
                    this.createBlock(x + dx, y + 3, z + dz, 'colored', skinColor);
                }
            }
        }

        // 四只鳍
        this.createVoxelBox(x - 10, y + 4, z - 4, 4, 2, 6, 'colored', skinColor);
        this.createVoxelBox(x + 7, y + 4, z - 4, 4, 2, 6, 'colored', skinColor);
        this.createVoxelBox(x - 8, y + 4, z + 6, 3, 2, 5, 'colored', skinColor);
        this.createVoxelBox(x + 6, y + 4, z + 6, 3, 2, 5, 'colored', skinColor);

        // 头部
        this.createVoxelBox(x - 3, y + 5, z - 14, 6, 5, 5, 'colored', skinColor);
        // 眼睛
        this.createBlock(x - 2, y + 8, z - 14, 'colored', 0x000000);
        this.createBlock(x + 2, y + 8, z - 14, 'colored', 0x000000);
    }

    // 生成巨型鲸鱼雕像 (三棵树高 ~18格)
    generateGiantWhale(x, y, z) {
        const bodyColor = 0x4682B4; // 钢蓝色
        const bellyColor = 0xE0E0E0; // 浅灰

        // 身体 (流线型)
        for (let dz = -15; dz <= 15; dz++) {
            const zFactor = 1 - (dz * dz) / 225;
            const radiusX = Math.max(1, Math.floor(6 * zFactor));
            const radiusY = Math.max(1, Math.floor(5 * zFactor));

            for (let dx = -radiusX; dx <= radiusX; dx++) {
                for (let dy = 0; dy < radiusY * 2; dy++) {
                    const color = (dy < radiusY) ? bellyColor : bodyColor;
                    this.createBlock(x + dx, y + dy + 5, z + dz, 'colored', color);
                }
            }
        }

        // 尾鳍
        for (let wing = -1; wing <= 1; wing += 2) {
            for (let dx = 1; dx <= 8; dx++) {
                this.createVoxelBox(x + wing * dx, y + 8, z + 16, 1, 3, 4, 'colored', bodyColor);
            }
        }

        // 背鳍
        for (let dy = 0; dy < 5; dy++) {
            this.createVoxelBox(x - 1, y + 15 + dy, z - 2, 2, 1, 4 - dy, 'colored', bodyColor);
        }

        // 胸鳍
        this.createVoxelBox(x - 8, y + 6, z - 5, 3, 2, 6, 'colored', bodyColor);
        this.createVoxelBox(x + 6, y + 6, z - 5, 3, 2, 6, 'colored', bodyColor);

        // 眼睛
        this.createBlock(x - 5, y + 10, z - 12, 'colored', 0x000000);
        this.createBlock(x + 5, y + 10, z - 12, 'colored', 0x000000);
    }

    // 生成山体瀑布 (优化版：自然造型、多层平台)
    generateMountainWaterfall(x, baseY, z, heightMap) {
        const stoneColor = 0x808080;
        const grassColor = 0x228B22;
        const waterColor = 0x4FA4B8; // 更清澈的水色
        const waterfallHeight = 35; // 稍微增高
        const mountainRadius = 25;

        // 1. 生成不规则山体
        for (let dx = -mountainRadius; dx <= mountainRadius; dx++) {
            for (let dz = -mountainRadius; dz <= mountainRadius; dz++) {
                const dist = Math.sqrt(dx * dx + dz * dz);
                if (dist > mountainRadius) continue;

                // 使用简单的伪噪声让山体不那么圆
                const noise = Math.sin(dx * 0.3) * Math.cos(dz * 0.3) * 4;
                const shapeFactor = 1 - (dist / mountainRadius);

                // 缓坡曲线 + 噪声扰动
                let h = Math.floor(waterfallHeight * shapeFactor * shapeFactor + noise);
                if (h < 0) h = 0;

                // 制造平台感：每隔几层压平一下
                if (h > 5 && h % 7 < 2) {
                    h -= (h % 7);
                }

                // 获取基础地形高度
                const mapX = Math.min(Math.max(0, x + dx), 199);
                const mapZ = Math.min(Math.max(0, z + dz), 199);
                const groundY = heightMap ? (heightMap[mapX] ? heightMap[mapX][mapZ] || 3 : 3) : 3;

                // 填充柱子
                for (let dy = groundY; dy <= groundY + h; dy++) {
                    const blockType = (dy === groundY + h && h > 2) ? 'grass' : 'stone';
                    this.createBlock(x + dx, dy, z + dz, blockType);
                }
            }
        }

        // 2. 瀑布主源头 (山顶)
        const topY = baseY + waterfallHeight;
        // 挖一个小天池
        for (let dx = -4; dx <= 4; dx++) {
            for (let dz = -4; dz <= 4; dz++) {
                if (dx * dx + dz * dz < 12) {
                    this.createBlock(x + dx, topY + 2, z + dz, 'water');
                }
            }
        }

        // 3. 瀑布流 (主水流 + 分支)
        // 主流向：Z轴负方向
        const flowDirs = [
            { ox: 0, oz: -1, width: 4 }, // 主流
            { ox: 3, oz: -1, width: 2 }  // 小分支
        ];

        for (const flow of flowDirs) {
            let cx = x + flow.ox * 5; // 起始偏移
            let cz = z - 5;
            let cy = topY + 2;

            // 模拟水流下落
            while (cy > baseY + 2) {
                // 水流宽度
                for (let w = -flow.width / 2; w <= flow.width / 2; w++) {
                    this.createBlock(cx + w, cy, cz, 'water');
                }

                // 向下流
                cy--;
                // 稍微向外延伸
                if (cy % 3 === 0) cz--;
            }
        }

        // 4. 山脚大水潭
        for (let dx = -15; dx <= 15; dx++) {
            for (let dz = -20; dz <= -5; dz++) {
                // 椭圆水潭
                if (dx * dx / 225 + (dz + 12) * (dz + 12) / 100 < 1.0) {
                    this.createBlock(x + dx, baseY + 2, z + dz, 'water');
                    this.createBlock(x + dx, baseY + 1, z + dz, 'stone');
                }
            }
        }
    }
}

// 初始化游戏
let game;
let initAttempts = 0;
let maxInitAttempts = 3;

function initializeGame() {
    initAttempts++;
    console.log(`🎯 第${initAttempts}次尝试初始化游戏...`);

    try {
        // 检查Three.js是否加载
        if (typeof THREE === 'undefined') {
            console.error('❌ Three.js 未加载！');
            if (initAttempts < maxInitAttempts) {
                console.log('🔄 1秒后重试...');
                setTimeout(initializeGame, 1000);
            } else {
                alert('Three.js 库加载失败，请刷新页面重试。');
            }
            return;
        }

        console.log('✅ Three.js 已加载，版本:', THREE.REVISION);

        game = new MinecraftGame();

        // 暴露游戏对象供调试
        window.game = game;

        console.log('🎉 游戏对象创建成功！');

        // 添加额外的调试信息
        setTimeout(() => {
            console.log('📊 游戏状态检查:');
            console.log('- 场景对象:', game.scene ? '✅' : '❌');
            console.log('- 摄像头对象:', game.camera ? '✅' : '❌');
            console.log('- 渲染器对象:', game.renderer ? '✅' : '❌');
            console.log('- 世界对象:', game.world ? '✅' : '❌');
            console.log('- 方块数量:', game.world ? game.world.blocks.length : 0);
            console.log('💡 请点击屏幕中央区域开始游戏！');
        }, 2000);

    } catch (error) {
        console.error('❌ 游戏初始化错误:', error);
        console.error('错误堆栈:', error.stack);

        if (initAttempts < maxInitAttempts) {
            console.log('🔄 2秒后重试...');
            setTimeout(initializeGame, 2000);
        } else {
            alert('游戏初始化失败: ' + error.message + '\n请刷新页面重试。');
        }
    }
}

window.addEventListener('load', () => {
    console.log('💻 页面加载完成，开始初始化游戏...');

    // 延迟一点时间确保所有资源加载完成
    setTimeout(initializeGame, 500);
});

// 添加全局错误处理和游戏状态检查
window.addEventListener('error', (event) => {
    console.error('🚨 全局错误:', event.error);
    console.error('错误详情:', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
    });
});

// 添加调试函数
window.checkGameStatus = function () {
    console.log('🔍 详细游戏状态检查:');

    if (!game) {
        console.log('❌ 游戏对象不存在');
        console.log('💡 请等待游戏初始化或刷新页面重试');
        return false;
    }

    console.log('✅ 游戏对象存在');
    console.log('🎮 游戏组件状态:');
    console.log('- 场景对象:', game.scene ? '✅' : '❌');
    console.log('- 摄像头:', game.camera ? '✅' : '❌');
    console.log('- 渲染器:', game.renderer ? '✅' : '❌');
    console.log('- 世界生成器:', game.world ? '✅' : '❌');
    console.log('- 方块数量:', game.world ? game.world.blocks.length : 0);
    console.log('- 指针锁定状态:', game.isPointerLocked ? '✅ 已锁定' : '❌ 未锁定');
    console.log('- 玩家位置:', game.playerPosition);

    // 检查DOM元素
    const gameContainer = document.getElementById('gameContainer');
    const instructions = document.getElementById('instructions');
    console.log('🖥️ DOM元素状态:');
    console.log('- 游戏容器:', gameContainer ? '✅' : '❌');
    console.log('- 说明界面:', instructions ? '✅' : '❌');
    console.log('- 说明界面可见性:', instructions ? instructions.style.display : 'N/A');

    // 检查Three.js
    console.log('📚 Three.js状态:');
    console.log('- Three.js加载:', typeof THREE !== 'undefined' ? '✅' : '❌');
    if (typeof THREE !== 'undefined') {
        console.log('- Three.js版本:', THREE.REVISION);
    }

    return true;
};

// 添加强制启动游戏的函数
window.forceStartGame = function () {
    console.log('🚀 强制启动游戏...');

    if (!game) {
        console.error('❌ 游戏对象不存在，无法强制启动');
        return;
    }

    const gameContainer = document.getElementById('gameContainer');
    const instructions = document.getElementById('instructions');

    if (gameContainer && instructions) {
        // 强制隐藏说明
        instructions.style.display = 'none';

        // 设置指针锁定状态
        game.isPointerLocked = true;

        console.log('✅ 游戏已强制启动');
        console.log('💡 现在可以使用WASD移动，鼠标控制视角');
    }
};