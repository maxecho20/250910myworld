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
        
        // 移动速度
        this.moveSpeed = 5;
        this.mouseSensitivity = 0.001; // 降低鼠标灵敏度，让控制更稳定
        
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
            
            this.loadSaveData();
            console.log('✅ 存档数据加载完成');
            
            this.animate();
            console.log('✅ 游戏循环启动完成');
            
            console.log('🎉 游戏初始化成功！点击屏幕开始游戏。');
        } catch(error) {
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
        for(let i = 0; i < 20; i++) {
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
        this.world.generateTerrain(40, 40); // 扩大到40x40的地图
        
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
        body.position.y = 0;
        body.castShadow = true;
        this.playerModel.add(body);
        
        // 头部 - 增加尺寸
        const headGeometry = new THREE.BoxGeometry(0.6, 0.6, 0.6);
        const headMaterial = new THREE.MeshLambertMaterial({ 
            color: 0xFFDBAE, // 肉色
            transparent: false
        });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.y = 1.05;
        head.castShadow = true;
        this.playerModel.add(head);
        
        // 右臂 - 增加尺寸
        const rightArmGeometry = new THREE.BoxGeometry(0.4, 1.2, 0.4);
        const armMaterial = new THREE.MeshLambertMaterial({ 
            color: 0xFFDBAE, // 肉色
            transparent: false
        });
        const rightArm = new THREE.Mesh(rightArmGeometry, armMaterial);
        rightArm.position.set(0.7, 0.1, 0);
        rightArm.castShadow = true;
        this.playerModel.add(rightArm);
        
        // 左臂
        const leftArm = new THREE.Mesh(rightArmGeometry, armMaterial.clone());
        leftArm.position.set(-0.7, 0.1, 0);
        leftArm.castShadow = true;
        this.playerModel.add(leftArm);
        
        // 右腿 - 增加尺寸
        const legGeometry = new THREE.BoxGeometry(0.4, 1.2, 0.4);
        const legMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x34495E, // 深灰色裤子
            transparent: false
        });
        const rightLeg = new THREE.Mesh(legGeometry, legMaterial);
        rightLeg.position.set(0.25, -1.35, 0);
        rightLeg.castShadow = true;
        this.playerModel.add(rightLeg);
        
        // 左腿
        const leftLeg = new THREE.Mesh(legGeometry, legMaterial.clone());
        leftLeg.position.set(-0.25, -1.35, 0);
        leftLeg.castShadow = true;
        this.playerModel.add(leftLeg);
        
        // 添加眼睛让角色更生动
        const eyeGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        const eyeMaterial = new THREE.MeshLambertMaterial({ color: 0x000000 });
        
        const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        leftEye.position.set(-0.15, 1.1, 0.25);
        this.playerModel.add(leftEye);
        
        const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial.clone());
        rightEye.position.set(0.15, 1.1, 0.25);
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
            switch(event.code) {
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
                    if(this.onGround) {
                        this.velocity.y = this.jumpForce;
                        this.playFootstepSound();
                    }
                    event.preventDefault();
                    break;
                case 'Escape':
                    if(this.isPointerLocked) {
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
            }
        });
        
        document.addEventListener('keyup', (event) => {
            switch(event.code) {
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
        
        for(let i = 0; i < blockTypes.length && i < this.inventory.length; i++) {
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
        
        if(!instructions || !gameContainer) {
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
            
            if(element === gameContainer) {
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
            if(this.isPointerLocked) {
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
            if(this.isPointerLocked) {
                event.preventDefault();
                if(event.button === 0) { // 左键
                    this.destroyBlock();
                } else if(event.button === 2) { // 右键
                    this.placeBlock();
                }
            }
        });
        
        // 禁止右键菜单
        document.addEventListener('contextmenu', (event) => {
            if(this.isPointerLocked) {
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
        if(!this.onGround) {
            this.velocity.y += this.gravity * deltaTime;
            // 限制最大下落速度
            if(this.velocity.y < -20) {
                this.velocity.y = -20;
            }
        }
        
        // 水平移动输入
        const horizontalVelocity = new THREE.Vector3();
        if(this.controls.forward) horizontalVelocity.z -= 1;
        if(this.controls.backward) horizontalVelocity.z += 1;
        if(this.controls.left) horizontalVelocity.x -= 1;
        if(this.controls.right) horizontalVelocity.x += 1;
        
        // 标准化并应用速度
        if(horizontalVelocity.length() > 0) {
            horizontalVelocity.normalize();
            horizontalVelocity.multiplyScalar(this.moveSpeed);
            
            // 根据摄像头方向调整移动
            const rotation = new THREE.Euler(0, this.mouseX, 0);
            horizontalVelocity.applyEuler(rotation);
            
            this.velocity.x = horizontalVelocity.x;
            this.velocity.z = horizontalVelocity.z;
            
            // 播放脚步声
            if(this.onGround && Math.random() < 0.02) {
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
        if(!this.checkCollision(newPositionX)) {
            this.playerPosition.x = newPositionX.x;
        } else {
            this.velocity.x = 0;
        }
        
        // Z轴碰撞检测
        const newPositionZ = this.playerPosition.clone();
        newPositionZ.z += movement.z;
        if(!this.checkCollision(newPositionZ)) {
            this.playerPosition.z = newPositionZ.z;
        } else {
            this.velocity.z = 0;
        }
        
        // Y轴碰撞检测（垂直移动）
        const newPositionY = this.playerPosition.clone();
        newPositionY.y += movement.y;
        
        if(this.velocity.y < 0) { // 下落
            if(this.checkGroundCollision(newPositionY)) {
                // 找到地面的精确位置
                const groundY = this.findGroundLevel(this.playerPosition.x, this.playerPosition.z);
                this.playerPosition.y = groundY + this.playerHeight/2;
                this.velocity.y = 0;
                this.onGround = true;
                
                // 着陆声音效果
                if(movement.y < -2) {
                    this.playFootstepSound();
                }
            } else {
                this.playerPosition.y = newPositionY.y;
                this.onGround = false;
            }
        } else if(this.velocity.y > 0) { // 上升
            if(this.checkCeilingCollision(newPositionY)) {
                this.velocity.y = 0;
            } else {
                this.playerPosition.y = newPositionY.y;
                this.onGround = false;
            }
        } else {
            // 检查是否还在地面上
            const testPos = this.playerPosition.clone();
            testPos.y -= 0.1;
            this.onGround = this.checkGroundCollision(testPos);
        }
        
        // 更新摄像头位置和旋转
        this.updateCameraPosition();
        
        // 更新玩家模型位置和动画
        this.updatePlayerModel(deltaTime);
    }
    
    updateCameraPosition() {
        if(this.isThirdPerson) {
            // 第三人称视角 - 能看到角色人偶
            const offset = this.cameraOffset.clone();
            
            // 根据玩家旋转调整摄像头位置
            offset.applyEuler(new THREE.Euler(0, this.mouseX, 0));
            
            // 让摄像头稍微高一点，俯视角度看角色
            const cameraPosition = this.playerPosition.clone().add(offset);
            cameraPosition.y += 1; // 额外抬高摄像头
            this.camera.position.copy(cameraPosition);
            
            // 让摄像头看向玩家的中心位置（身体中部）
            const lookAtTarget = this.playerPosition.clone();
            lookAtTarget.y += 0.5; // 看向玩家身体中部
            this.camera.lookAt(lookAtTarget);
            
            // 大幅减少鼠标上下控制的影响，让视角更稳定，防止倒置
            this.camera.rotation.x += this.mouseY * 0.05; // 从0.1进一步降低到0.05
            // 确保Z轴旋转始终为0，保持水平不倾斜
            this.camera.rotation.z = 0;
        } else {
            // 第一人称视角 - 从角色眼睛看出去，看不到人偶
            // 摄像头位置设置在玩家头部位置
            const eyePosition = this.playerPosition.clone();
            eyePosition.y += 0.8; // 眼睛高度（略低于头部中心）
            this.camera.position.copy(eyePosition);
            
            // 使用鼠标控制视角，但确保Z轴始终为0，保持水平
            this.camera.rotation.set(this.mouseY, this.mouseX, 0);
        }
    }
    
    updatePlayerModel(deltaTime) {
        if(!this.playerModel) return;
        
        // 更新玩家模型位置
        this.playerModel.position.copy(this.playerPosition);
        
        // 更新玩家模型朝向
        this.playerModel.rotation.y = this.mouseX;
        
        // 检查是否真的在移动（不仅仅是速度不为0，还要检查实际位移）
        const isMoving = this.onGround && (Math.abs(this.velocity.x) > 0.1 || Math.abs(this.velocity.z) > 0.1);
        
        if(isMoving) {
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
            if(this.playerModel.head) {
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
            if(this.playerModel.head) {
                this.playerModel.head.rotation.x = 0;
            }
        }
        
        // 跳跃和下落动画（优先级最高）
        if(!this.onGround) {
            if(this.velocity.y > 0) {
                // 跳跃时的姿势 - 手臂向上
                this.playerModel.rightArm.rotation.x = -0.8;
                this.playerModel.leftArm.rotation.x = -0.8;
                this.playerModel.rightLeg.rotation.x = -0.3;
                this.playerModel.leftLeg.rotation.x = -0.3;
            } else if(this.velocity.y < -5) {
                // 快速下落时的姿势 - 手臂向下
                this.playerModel.rightArm.rotation.x = 0.5;
                this.playerModel.leftArm.rotation.x = 0.5;
                this.playerModel.rightLeg.rotation.x = 0.2;
                this.playerModel.leftLeg.rotation.x = 0.2;
            }
            
            // 空中时身体和头部保持稳定
            this.playerModel.rotation.z = 0;
            if(this.playerModel.head) {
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
            if(blockType === 'grass') {
                this.drawBlockPreview(ctx, '#7CB342', '#8BC34A');
            } else if(blockType === 'stone') {
                this.drawBlockPreview(ctx, '#757575', '#9E9E9E');
            } else if(blockType === 'wood') {
                this.drawBlockPreview(ctx, '#8D6E63', '#A1887F');
            } else if(blockType === 'leaves') {
                this.drawBlockPreview(ctx, '#228B22', '#32CD32');
            } else if(blockType === 'bread') {
                this.drawBlockPreview(ctx, '#D2691E', '#F4A460');
            } else if(blockType === 'apple') {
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
        for(let i = 0; i < 20; i++) {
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
        
        // 检测交集
        const intersects = this.raycaster.intersectObjects(this.world.blocks);
        
        if(intersects.length > 0) {
            const intersect = intersects[0];
            return {
                block: intersect.object,
                point: intersect.point,
                face: intersect.face,
                normal: intersect.face.normal
            };
        }
        
        return null;
    }
    
    destroyBlock() {
        const target = this.getTargetBlock();
        if(target) {
            const block = target.block;
            const position = block.position.clone();
            const blockType = block.userData.blockType;
            
            // 创建破坏粒子效果
            this.createBreakParticles(position, blockType);
            
            // 从场景中移除
            this.scene.remove(block);
            
            // 从世界数据中移除
            const index = this.world.blocks.indexOf(block);
            if(index > -1) {
                this.world.blocks.splice(index, 1);
            }
            
            // 从世界网格中移除
            const key = `${position.x},${position.y},${position.z}`;
            delete this.world.worldGrid[key];
            
            console.log(`破坏了位置 (${position.x}, ${position.y}, ${position.z}) 的方块`);
        }
    }
    
    placeBlock() {
        const target = this.getTargetBlock();
        if(target) {
            // 计算新方块位置（沿着法线方向）
            const newPosition = new THREE.Vector3()
                .copy(target.point)
                .add(target.normal.clone().multiplyScalar(0.5))
                .floor();
            
            // 检查位置是否被占用
            const key = `${newPosition.x},${newPosition.y},${newPosition.z}`;
            if(!this.world.worldGrid[key]) {
                // 检查是否与玩家冲突
                const playerPos = this.playerPosition;
                const distance = newPosition.distanceTo(playerPos);
                
                if(distance > 1.5) { // 防止在玩家位置放置方块
                    // 检查是否放置食物
                    if(this.selectedBlockType === 'bread' || this.selectedBlockType === 'apple') {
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
    checkCollision(position) {
        const minX = Math.floor(position.x - this.playerRadius);
        const maxX = Math.floor(position.x + this.playerRadius);
        const minY = Math.floor(position.y - this.playerHeight/2);
        const maxY = Math.floor(position.y + this.playerHeight/2);
        const minZ = Math.floor(position.z - this.playerRadius);
        const maxZ = Math.floor(position.z + this.playerRadius);
        
        for(let x = minX; x <= maxX; x++) {
            for(let y = minY; y <= maxY; y++) {
                for(let z = minZ; z <= maxZ; z++) {
                    const key = `${x},${y},${z}`;
                    if(this.world.worldGrid[key]) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
    
    checkGroundCollision(position) {
        const minX = Math.floor(position.x - this.playerRadius);
        const maxX = Math.floor(position.x + this.playerRadius);
        const y = Math.floor(position.y - this.playerHeight/2);
        const minZ = Math.floor(position.z - this.playerRadius);
        const maxZ = Math.floor(position.z + this.playerRadius);
        
        for(let x = minX; x <= maxX; x++) {
            for(let z = minZ; z <= maxZ; z++) {
                const key = `${x},${y},${z}`;
                if(this.world.worldGrid[key]) {
                    return true;
                }
            }
        }
        return false;
    }
    
    checkCeilingCollision(position) {
        const minX = Math.floor(position.x - this.playerRadius);
        const maxX = Math.floor(position.x + this.playerRadius);
        const y = Math.floor(position.y + this.playerHeight/2);
        const minZ = Math.floor(position.z - this.playerRadius);
        const maxZ = Math.floor(position.z + this.playerRadius);
        
        for(let x = minX; x <= maxX; x++) {
            for(let z = minZ; z <= maxZ; z++) {
                const key = `${x},${y},${z}`;
                if(this.world.worldGrid[key]) {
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
        
        // 从上往下搜索最高的地面方块
        for(let y = 25; y >= 0; y--) {
            const key = `${blockX},${y},${blockZ}`;
            if(this.world.worldGrid[key]) {
                return y + 1; // 返回方块上面的高度
            }
        }
        return 1; // 如果没有找到，返回默认高度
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
        if(this.isPaused) {
            pauseMenu.classList.add('visible');
            if(this.isPointerLocked) {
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
        for(const particle of this.particles) {
            this.scene.remove(particle.mesh);
        }
        this.particles = [];
        
        // 重新初始化物品栏，给每种方块99个
        this.initializeInventory();
        
        this.resumeGame();
        
        console.log('🎆 游戏已重新开始，物品栏已重新填充！');
    }
    
    toggleFullscreen() {
        if(!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    }
    
    toggleFoodMode() {
        // 在食物和建筑方块之间切换
        const foodBlocks = ['bread', 'apple'];
        const buildBlocks = ['grass', 'stone', 'wood', 'leaves'];
        
        if(foodBlocks.includes(this.selectedBlockType)) {
            this.selectBlockType('grass');
        } else {
            this.selectBlockType('bread');
        }
    }
    
    toggleCameraView() {
        this.isThirdPerson = !this.isThirdPerson;
        console.log(this.isThirdPerson ? '📹 切换到第三人称视角' : '📹 切换到第一人称视角');
        
        // 更新玩家模型可见性
        if(this.playerModel) {
            this.playerModel.visible = this.isThirdPerson;
        }
    }
    
    // 新增：切换到第一人称视角
    switchToFirstPerson() {
        if(this.isThirdPerson) {
            this.isThirdPerson = false;
            console.log('📹 E键 - 切换到第一人称视角（不显示人偶）');
            
            // 隐藏玩家模型
            if(this.playerModel) {
                this.playerModel.visible = false;
            }
            
            // 显示切换提示
            this.showViewSwitchTip('第一人称视角 - 从角色眼睛看世界');
        }
    }
    
    // 新增：切换到第三人称视角
    switchToThirdPerson() {
        if(!this.isThirdPerson) {
            this.isThirdPerson = true;
            console.log('📹 Q键 - 切换到第三人称视角（显示人偶）');
            
            // 显示玩家模型
            if(this.playerModel) {
                this.playerModel.visible = true;
            }
            
            // 显示切换提示
            this.showViewSwitchTip('第三人称视角 - 观察角色动作');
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
            if(tip.parentNode) {
                document.body.removeChild(tip);
            }
        }, 2000);
    }
    
    // 生存系统方法
    takeDamage(amount) {
        this.health -= amount;
        if(this.health < 0) this.health = 0;
        
        // 震动效果
        this.camera.rotation.x += (Math.random() - 0.5) * 0.02;
    }
    
    heal(amount) {
        this.health += amount;
        if(this.health > this.maxHealth) this.health = this.maxHealth;
    }
    
    feed(amount) {
        this.hunger += amount;
        if(this.hunger > this.maxHunger) this.hunger = this.maxHunger;
        
        // 吃东西可以回血
        if(this.hunger > 80) {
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
        
        for(let i = 0; i < particleCount; i++) {
            const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
            let material;
            
            // 根据方块类型决定粒子颜色
            switch(blockType) {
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
        
        switch(foodType) {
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
        for(let i = 0; i < 36; i++) {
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
        if(craftingMenu.classList.contains('visible')) {
            this.closeCraftingMenu();
        } else {
            this.openCraftingMenu();
        }
    }
    
    openCraftingMenu() {
        if(this.isPointerLocked) {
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
        for(let i = 0; i < this.inventory.length; i++) {
            if(this.inventory[i] && this.inventory[i].type === itemType) {
                this.inventory[i].count += count;
                this.updateInventoryDisplay();
                return true;
            }
        }
        
        // 找空槽位
        for(let i = 0; i < this.inventory.length; i++) {
            if(!this.inventory[i]) {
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
        
        for(let i = 0; i < this.inventory.length; i++) {
            const slot = slots[i];
            const item = this.inventory[i];
            
            if(item) {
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
        
        switch(itemType) {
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
        
        for(const recipe of recipes) {
            if(this.matchesPattern(recipe.pattern)) {
                return recipe.result;
            }
        }
        
        return null;
    }
    
    matchesPattern(pattern) {
        for(let i = 0; i < 9; i++) {
            const gridItem = this.craftingGrid[i];
            const patternItem = pattern[i];
            
            if(!gridItem && !patternItem) continue;
            if(!gridItem || !patternItem) return false;
            if(gridItem.type !== patternItem) return false;
        }
        return true;
    }
    
    // 拖拽系统
    handleMouseDown(e) {
        if(!document.getElementById('craftingMenu').classList.contains('visible')) return;
        
        const slot = e.target.closest('.item-slot');
        if(slot && slot.classList.contains('occupied')) {
            this.isDragging = true;
            this.dragSlot = slot;
            // 创建拖拽图标
            this.createDragIcon(e.clientX, e.clientY, slot);
        }
    }
    
    handleMouseMove(e) {
        if(this.isDragging && this.dragIcon) {
            this.dragIcon.style.left = (e.clientX - 16) + 'px';
            this.dragIcon.style.top = (e.clientY - 16) + 'px';
        }
    }
    
    handleMouseUp(e) {
        if(this.isDragging) {
            const targetSlot = e.target.closest('.item-slot');
            if(targetSlot && targetSlot !== this.dragSlot) {
                this.swapItems(this.dragSlot, targetSlot);
            }
            
            if(this.dragIcon) {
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
        if(worldMenu.style.display === 'block') {
            this.closeWorldMenu();
        } else {
            this.openWorldMenu();
        }
    }
    
    openWorldMenu() {
        if(this.isPointerLocked) {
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
        for(const [key, block] of Object.entries(this.world.worldGrid)) {
            const [x, y, z] = key.split(',').map(Number);
            worldData.blocks.push({
                x, y, z,
                type: block.userData.blockType
            });
        }
        
        localStorage.setItem(`minecraft_save_${slotIndex}`, JSON.stringify(worldData));
        console.log(`世界已保存到槽位 ${slotIndex}`);
        this.updateSaveSlots();
    }
    
    loadWorld(slotIndex = 0) {
        const saveData = localStorage.getItem(`minecraft_save_${slotIndex}`);
        if(!saveData) {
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
            for(const blockData of worldData.blocks) {
                this.world.createBlock(blockData.x, blockData.y, blockData.z, blockData.type);
            }
            
            this.updateInventoryDisplay();
            console.log(`世界已从槽位 ${slotIndex} 加载`);
            return true;
        } catch(error) {
            console.error('加载存档失败:', error);
            return false;
        }
    }
    
    clearWorld() {
        // 清理所有方块
        for(const block of this.world.blocks) {
            this.scene.remove(block);
        }
        this.world.blocks = [];
        this.world.worldGrid = {};
        
        // 清理怪物和粒子
        for(const monster of this.monsters) {
            this.scene.remove(monster);
        }
        this.monsters = [];
        
        for(const particle of this.particles) {
            this.scene.remove(particle.mesh);
        }
        this.particles = [];
    }
    
    updateSaveSlots() {
        const saveSlots = document.getElementById('saveSlots');
        saveSlots.innerHTML = '';
        
        for(let i = 0; i < 5; i++) {
            const saveData = localStorage.getItem(`minecraft_save_${i}`);
            const slotDiv = document.createElement('div');
            slotDiv.style.cssText = 'margin: 10px 0; padding: 10px; background: rgba(255,255,255,0.1); border-radius: 5px;';
            
            if(saveData) {
                try {
                    const data = JSON.parse(saveData);
                    const date = new Date(data.timestamp).toLocaleString();
                    slotDiv.innerHTML = `
                        <div>存档 ${i + 1} - ${date}</div>
                        <button onclick="game.loadWorld(${i})" style="margin: 5px;">加载</button>
                        <button onclick="game.saveWorld(${i})" style="margin: 5px;">保存</button>
                        <button onclick="game.deleteSave(${i})" style="margin: 5px;">删除</button>
                    `;
                } catch(e) {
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
        if(confirm('确定删除这个存档吗？')) {
            localStorage.removeItem(`minecraft_save_${slotIndex}`);
            this.updateSaveSlots();
        }
    }
    
    loadSaveData() {
        // 尝试加载最后一次的游戏
        const lastSave = localStorage.getItem('minecraft_last_save');
        if(lastSave) {
            this.loadWorld(parseInt(lastSave));
        }
    }
    
    createNewWorld() {
        if(confirm('创建新世界将清空当前数据，确定继续吗？')) {
            this.restartGame();
            this.closeWorldMenu();
        }
    }
    
    // 性能优化系统
    updateVisibility() {
        // 检查相机位置是否变化
        const cameraPosition = this.camera.position;
        if(cameraPosition.distanceTo(this.lastCameraPosition) < 1) {
            return; // 位置变化不大，跳过更新
        }
        
        this.lastCameraPosition.copy(cameraPosition);
        
        // 视锥剔除和距离剔除
        const frustum = new THREE.Frustum();
        const matrix = new THREE.Matrix4().multiplyMatrices(
            this.camera.projectionMatrix, 
            this.camera.matrixWorldInverse
        );
        frustum.setFromProjectionMatrix(matrix);
        
        for(const block of this.world.blocks) {
            const distance = block.position.distanceTo(cameraPosition);
            
            // 距离剔除
            if(distance > this.renderDistance) {
                block.visible = false;
                continue;
            }
            
            // 视锥剔除
            const boundingBox = new THREE.Box3().setFromObject(block);
            block.visible = frustum.intersectsBox(boundingBox);
            
            // LOD系统 - 远距离简化
            if(distance > this.renderDistance * 0.5) {
                if(block.material.length) {
                    // 多材质方块
                    for(const mat of block.material) {
                        mat.wireframe = true;
                    }
                } else {
                    block.material.wireframe = true;
                }
            } else {
                if(block.material.length) {
                    for(const mat of block.material) {
                        mat.wireframe = false;
                    }
                } else {
                    block.material.wireframe = false;
                }
            }
        }
    }
    
    // 优化碰撞检测
    checkCollisionOptimized(position) {
        // 只检查玩家周围的方块
        const range = 2;
        const px = Math.floor(position.x);
        const py = Math.floor(position.y);
        const pz = Math.floor(position.z);
        
        for(let x = px - range; x <= px + range; x++) {
            for(let y = py - range; y <= py + range; y++) {
                for(let z = pz - range; z <= pz + range; z++) {
                    const key = `${x},${y},${z}`;
                    if(this.world.worldGrid[key]) {
                        // 精确的AABB碰撞检测
                        if(this.aabbCollision(position, {x, y, z})) {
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
        const py = playerPos.y - this.playerHeight/2;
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
        if(performance.memory) {
            setInterval(() => {
                const memInfo = performance.memory;
                if(memInfo.usedJSHeapSize > memInfo.jsHeapSizeLimit * 0.9) {
                    console.warn('内存使用过高，进行垃圾回收...');
                    this.performGarbageCollection();
                }
            }, 10000);
        }
    }
    
    handleGameError(error) {
        // 尝试恢复游戏状态
        try {
            if(error.message.includes('WebGL')) {
                this.handleWebGLError();
            } else if(error.message.includes('memory')) {
                this.performGarbageCollection();
            }
        } catch(e) {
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
            if(distance > 100) {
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
        if(now - this.lastTime >= 1000) {
            const fps = Math.round(this.frameCount * 1000 / (now - this.lastTime));
            document.getElementById('fps').textContent = fps;
            this.frameCount = 0;
            this.lastTime = now;
        }
        
        // 更新位置显示
        const pos = this.playerPosition;
        document.getElementById('position').textContent = 
            `${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}`;
        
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
    
    updateSurvival(deltaTime) {
        // 饱食度下降
        this.hunger -= this.hungerDecayRate * deltaTime;
        if(this.hunger < 0) this.hunger = 0;
        
        // 饥饿时扣血
        if(this.hunger <= 0) {
            this.health -= 5 * deltaTime;
            if(this.health < 0) this.health = 0;
        }
        
        // 游戏结束检查
        if(this.health <= 0) {
            this.gameOver();
        }
    }
    
    updateParticles(deltaTime) {
        for(let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            particle.life -= deltaTime;
            
            if(particle.life <= 0) {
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
        if(sunLight) {
            if(isNight) {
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
        
        if(!this.isPaused) {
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
        this.blocks = [];
        this.worldGrid = {}; // 用于快速查找方块位置
        this.createBlockTextures();
    }
    
    createBlockTextures() {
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
    }
    
    createGrassTopTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        
        // 基础绿色
        ctx.fillStyle = '#7CB342';
        ctx.fillRect(0, 0, 64, 64);
        
        // 添加纹理细节
        ctx.fillStyle = '#8BC34A';
        for(let i = 0; i < 100; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 3 + 1;
            ctx.fillRect(x, y, size, size);
        }
        
        // 添加深色细节
        ctx.fillStyle = '#689F38';
        for(let i = 0; i < 50; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 2 + 1;
            ctx.fillRect(x, y, size, size);
        }
        
        return new THREE.CanvasTexture(canvas);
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
        for(let i = 0; i < 80; i++) {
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
        for(let i = 0; i < 150; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 3 + 1;
            ctx.fillRect(x, y, size, size);
        }
        
        // 添加亮色细节
        ctx.fillStyle = '#A1887F';
        for(let i = 0; i < 80; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 2 + 1;
            ctx.fillRect(x, y, size, size);
        }
        
        return new THREE.CanvasTexture(canvas);
    }
    
    createStoneTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        
        // 基础石头颜色
        ctx.fillStyle = '#757575';
        ctx.fillRect(0, 0, 64, 64);
        
        // 添加石头纹理
        ctx.fillStyle = '#9E9E9E';
        for(let i = 0; i < 100; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 3 + 1;
            ctx.fillRect(x, y, size, size);
        }
        
        // 添加深色细节
        ctx.fillStyle = '#616161';
        for(let i = 0; i < 80; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 2 + 1;
            ctx.fillRect(x, y, size, size);
        }
        
        return new THREE.CanvasTexture(canvas);
    }
    
    createWoodTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        
        // 基础木头颜色
        ctx.fillStyle = '#8D6E63';
        ctx.fillRect(0, 0, 64, 64);
        
        // 添加木纹（垂直线条）
        ctx.fillStyle = '#6D4C41';
        for(let x = 0; x < 64; x += 8) {
            const offset = Math.random() * 2;
            ctx.fillRect(x + offset, 0, 2, 64);
        }
        
        // 添加亮色细节
        ctx.fillStyle = '#A1887F';
        for(let i = 0; i < 50; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 2 + 1;
            ctx.fillRect(x, y, size, size);
        }
        
        return new THREE.CanvasTexture(canvas);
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
        for(let radius = 5; radius < 30; radius += 5) {
            ctx.strokeStyle = '#6D4C41';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // 添加纹理细节
        ctx.fillStyle = '#A1887F';
        for(let i = 0; i < 30; i++) {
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
        for(let i = 0; i < 80; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 4 + 2;
            ctx.fillRect(x, y, size, size);
        }
        
        // 添加亮绿色细节
        ctx.fillStyle = '#32CD32';
        for(let i = 0; i < 60; i++) {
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
        for(let i = 0; i < 60; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 3 + 1;
            ctx.fillRect(x, y, size, size);
        }
        
        // 添加亮色细节
        ctx.fillStyle = '#F4A460';
        for(let i = 0; i < 40; i++) {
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
        for(let i = 0; i < 50; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 4 + 2;
            ctx.fillRect(x, y, size, size);
        }
        
        // 添加亮色高光
        ctx.fillStyle = '#FF6347';
        for(let i = 0; i < 30; i++) {
            const x = Math.random() * 64;
            const y = Math.random() * 64;
            const size = Math.random() * 2 + 1;
            ctx.fillRect(x, y, size, size);
        }
        
        return new THREE.CanvasTexture(canvas);
    }
    
    generateTerrain(width, depth) {
        console.log(`开始生成 ${width}x${depth} 的程序化地形`);
        
        // 改进的地形生成 - 更平整的地面
        const baseHeight = 5; // 基础地面高度
        const noiseScale = 0.05; // 减小噪声比例，让地形更平缓
        const heightVariation = 3; // 减小高度变化
        
        // 预先计算高度图，确保连续性
        const heightMap = [];
        for(let x = 0; x < width; x++) {
            heightMap[x] = [];
            for(let z = 0; z < depth; z++) {
                let height = baseHeight;
                
                // 使用更平滑的噪声
                height += Math.sin(x * noiseScale * Math.PI) * heightVariation * 0.3;
                height += Math.sin(z * noiseScale * Math.PI) * heightVariation * 0.3;
                height += Math.sin((x + z) * noiseScale * Math.PI * 0.5) * heightVariation * 0.2;
                
                // 添加少量随机性，但确保平滑
                height += (Math.random() - 0.5) * 0.5;
                
                // 确保高度为整数且合理
                heightMap[x][z] = Math.max(1, Math.floor(height));
            }
        }
        
        // 应用平滑算法确保地面更平整
        for(let pass = 0; pass < 2; pass++) {
            for(let x = 1; x < width - 1; x++) {
                for(let z = 1; z < depth - 1; z++) {
                    // 取周围点的平均值进行平滑
                    const neighbors = [
                        heightMap[x-1][z], heightMap[x+1][z],
                        heightMap[x][z-1], heightMap[x][z+1],
                        heightMap[x][z]
                    ];
                    const avgHeight = neighbors.reduce((a, b) => a + b) / neighbors.length;
                    heightMap[x][z] = Math.floor(avgHeight);
                }
            }
        }
        
        // 生成方块
        for(let x = 0; x < width; x++) {
            for(let z = 0; z < depth; z++) {
                const terrainHeight = heightMap[x][z];
                
                // 生成垂直方块列
                for(let y = 0; y <= terrainHeight; y++) {
                    let blockType;
                    
                    if(y === terrainHeight && y > 2) {
                        blockType = 'grass'; // 表面草地
                    } else if(y >= terrainHeight - 2 && y > 0) {
                        blockType = 'dirt'; // 土层（减少到2层）
                    } else {
                        blockType = 'stone'; // 石头层
                    }
                    
                    this.createBlock(x, y, z, blockType);
                }
                
                // 在草地上生成树木和食物（减少概率，避免地面过乱）
                if(terrainHeight > 3 && terrainHeight < 8) {
                    const rand = Math.random();
                    if(rand < 0.02) { // 降低到2%概率生成树
                        this.generateTree(x, terrainHeight + 1, z);
                    } else if(rand < 0.03) { // 1%概率生成食物
                        const foodType = Math.random() < 0.5 ? 'bread' : 'apple';
                        this.createBlock(x, terrainHeight + 1, z, foodType);
                    }
                }
            }
        }
        
        console.log(`地形生成完成！生成了更平整的地面`);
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
        
        return Math.max(1, Math.floor(height + scale/2));
    }
    
    // 生成树木
    generateTree(x, y, z) {
        const trunkHeight = 4 + Math.floor(Math.random() * 2); // 4-5格高
        
        // 生成树干
        for(let i = 0; i < trunkHeight; i++) {
            this.createBlock(x, y + i, z, 'wood');
        }
        
        // 生成树冠（简单的球形）
        const leavesY = y + trunkHeight;
        const leavesRadius = 2;
        
        for(let dx = -leavesRadius; dx <= leavesRadius; dx++) {
            for(let dy = -1; dy <= 2; dy++) {
                for(let dz = -leavesRadius; dz <= leavesRadius; dz++) {
                    const distance = Math.sqrt(dx*dx + dy*dy + dz*dz);
                    if(distance <= leavesRadius && Math.random() < 0.8) {
                        const leafX = x + dx;
                        const leafY = leavesY + dy;
                        const leafZ = z + dz;
                        
                        // 检查位置是否空闲
                        const key = `${leafX},${leafY},${leafZ}`;
                        if(!this.worldGrid[key]) {
                            this.createBlock(leafX, leafY, leafZ, 'leaves');
                        }
                    }
                }
            }
        }
    }
    
    createBlock(x, y, z, type = 'grass') {
        const geometry = new THREE.BoxGeometry(1, 1, 1);
        
        let materials;
        if(type === 'grass') {
            materials = [
                new THREE.MeshLambertMaterial({ map: this.grassSideTexture }), // 右
                new THREE.MeshLambertMaterial({ map: this.grassSideTexture }), // 左
                new THREE.MeshLambertMaterial({ map: this.grassTopTexture }), // 上
                new THREE.MeshLambertMaterial({ map: this.dirtTexture }), // 下
                new THREE.MeshLambertMaterial({ map: this.grassSideTexture }), // 前
                new THREE.MeshLambertMaterial({ map: this.grassSideTexture })  // 后
            ];
        } else if(type === 'stone') {
            materials = new THREE.MeshLambertMaterial({ map: this.stoneTexture });
        } else if(type === 'wood') {
            materials = [
                new THREE.MeshLambertMaterial({ map: this.woodTexture }), // 右
                new THREE.MeshLambertMaterial({ map: this.woodTexture }), // 左
                new THREE.MeshLambertMaterial({ map: this.woodTopTexture }), // 上
                new THREE.MeshLambertMaterial({ map: this.woodTopTexture }), // 下
                new THREE.MeshLambertMaterial({ map: this.woodTexture }), // 前
                new THREE.MeshLambertMaterial({ map: this.woodTexture })  // 后
            ];
        } else if(type === 'leaves') {
            materials = new THREE.MeshLambertMaterial({ 
                map: this.leavesTexture,
                transparent: true,
                opacity: 0.8
            });
        } else if(type === 'dirt') {
            materials = new THREE.MeshLambertMaterial({ map: this.dirtTexture });
        } else if(type === 'bread') {
            materials = new THREE.MeshLambertMaterial({ map: this.breadTexture });
        } else if(type === 'apple') {
            materials = new THREE.MeshLambertMaterial({ map: this.appleTexture });
        } else {
            materials = new THREE.MeshLambertMaterial({ map: this.dirtTexture });
        }
        
        const block = new THREE.Mesh(geometry, materials);
        block.position.set(x, y, z);
        block.castShadow = true;
        block.receiveShadow = true;
        
        // 添加方块类型信息
        block.userData.blockType = type;
        
        this.scene.add(block);
        this.blocks.push(block);
        
        // 添加到世界网格
        const key = `${x},${y},${z}`;
        this.worldGrid[key] = block;
        
        return block;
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
        if(typeof THREE === 'undefined') {
            console.error('❌ Three.js 未加载！');
            if(initAttempts < maxInitAttempts) {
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
        
    } catch(error) {
        console.error('❌ 游戏初始化错误:', error);
        console.error('错误堆栈:', error.stack);
        
        if(initAttempts < maxInitAttempts) {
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
window.checkGameStatus = function() {
    console.log('🔍 详细游戏状态检查:');
    
    if(!game) {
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
    if(typeof THREE !== 'undefined') {
        console.log('- Three.js版本:', THREE.REVISION);
    }
    
    return true;
};

// 添加强制启动游戏的函数
window.forceStartGame = function() {
    console.log('🚀 强制启动游戏...');
    
    if(!game) {
        console.error('❌ 游戏对象不存在，无法强制启动');
        return;
    }
    
    const gameContainer = document.getElementById('gameContainer');
    const instructions = document.getElementById('instructions');
    
    if(gameContainer && instructions) {
        // 强制隐藏说明
        instructions.style.display = 'none';
        
        // 设置指针锁定状态
        game.isPointerLocked = true;
        
        console.log('✅ 游戏已强制启动');
        console.log('💡 现在可以使用WASD移动，鼠标控制视角');
    }
};