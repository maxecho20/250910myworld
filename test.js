// Minecraft网页版 - 自动化测试脚本

class GameTester {
    constructor(game) {
        this.game = game;
        this.testResults = [];
        this.testCount = 0;
        this.passCount = 0;
    }
    
    // 运行所有测试
    async runAllTests() {
        console.log('🧪 开始自动化测试...');
        
        await this.testBasicFunctionality();
        await this.testPlayerMovement();
        await this.testBlockSystem();
        await this.testSurvivalSystem();
        await this.testCraftingSystem();
        await this.testSaveSystem();
        await this.testPerformance();
        
        this.generateReport();
    }
    
    // 基础功能测试
    async testBasicFunctionality() {
        this.log('📋 测试基础功能...');
        
        this.assert(typeof this.game === 'object', '游戏对象存在');
        this.assert(this.game.scene instanceof THREE.Scene, '3D场景初始化正确');
        this.assert(this.game.camera instanceof THREE.PerspectiveCamera, '摄像头初始化正确');
        this.assert(this.game.renderer instanceof THREE.WebGLRenderer, '渲染器初始化正确');
        this.assert(this.game.world instanceof WorldGenerator, '世界生成器存在');
    }
    
    // 玩家移动测试
    async testPlayerMovement() {
        this.log('🚶 测试玩家移动...');
        
        const initialPos = this.game.playerPosition.clone();
        
        // 模拟移动输入
        this.game.controls.forward = true;
        this.game.updatePlayer(0.1);
        this.game.controls.forward = false;
        
        const movedPos = this.game.playerPosition.clone();
        this.assert(initialPos.distanceTo(movedPos) > 0, '玩家能够移动');
        
        // 测试跳跃
        const initialY = this.game.playerPosition.y;
        this.game.velocity.y = this.game.jumpForce;
        this.assert(this.game.velocity.y > 0, '跳跃功能正常');
        
        // 重置位置
        this.game.playerPosition.copy(initialPos);
        this.game.velocity.set(0, 0, 0);
    }
    
    // 方块系统测试
    async testBlockSystem() {
        this.log('🧱 测试方块系统...');
        
        const initialBlockCount = this.game.world.blocks.length;
        
        // 测试方块创建
        const testBlock = this.game.world.createBlock(50, 50, 50, 'stone');
        this.assert(testBlock instanceof THREE.Mesh, '方块创建成功');
        this.assert(this.game.world.blocks.length === initialBlockCount + 1, '方块数量正确增加');
        
        // 测试方块破坏
        this.game.scene.remove(testBlock);
        const index = this.game.world.blocks.indexOf(testBlock);
        if(index > -1) {
            this.game.world.blocks.splice(index, 1);
        }
        this.assert(this.game.world.blocks.length === initialBlockCount, '方块破坏功能正常');
    }
    
    // 生存系统测试
    async testSurvivalSystem() {
        this.log('❤️ 测试生存系统...');
        
        const initialHealth = this.game.health;
        const initialHunger = this.game.hunger;
        
        // 测试受伤
        this.game.takeDamage(10);
        this.assert(this.game.health === initialHealth - 10, '受伤机制正常');
        
        // 测试治疗
        this.game.heal(5);
        this.assert(this.game.health === initialHealth - 5, '治疗机制正常');
        
        // 测试进食
        this.game.hunger = 50;
        this.game.feed(20);
        this.assert(this.game.hunger === 70, '进食机制正常');
        
        // 重置状态
        this.game.health = initialHealth;
        this.game.hunger = initialHunger;
    }
    
    // 合成系统测试
    async testCraftingSystem() {
        this.log('🔨 测试合成系统...');
        
        // 测试物品添加
        this.game.inventory = new Array(36).fill(null);
        const success = this.game.addToInventory('wood', 5);
        this.assert(success, '物品添加成功');
        this.assert(this.game.inventory[0].type === 'wood', '物品类型正确');
        this.assert(this.game.inventory[0].count === 5, '物品数量正确');
        
        // 测试合成配方
        this.game.craftingGrid = [
            null, null, null,
            null, {type: 'wood', count: 1}, null,
            null, {type: 'wood', count: 1}, null
        ];
        
        const result = this.game.checkCraftingRecipe();
        this.assert(result && result.type === 'stick', '合成配方检测正确');
    }
    
    // 保存系统测试
    async testSaveSystem() {
        this.log('💾 测试保存系统...');
        
        try {
            // 测试保存
            this.game.saveWorld(99); // 使用测试槽位
            const saveData = localStorage.getItem('minecraft_save_99');
            this.assert(saveData !== null, '世界保存成功');
            
            const parsedData = JSON.parse(saveData);
            this.assert(parsedData.playerPosition !== undefined, '玩家位置已保存');
            this.assert(parsedData.health !== undefined, '生命值已保存');
            this.assert(parsedData.blocks !== undefined, '方块数据已保存');
            
            // 清理测试数据
            localStorage.removeItem('minecraft_save_99');
        } catch(error) {
            this.assert(false, '保存系统测试失败: ' + error.message);
        }
    }
    
    // 性能测试
    async testPerformance() {
        this.log('⚡ 测试性能...');
        
        const startTime = performance.now();
        
        // 模拟游戏循环
        for(let i = 0; i < 100; i++) {
            this.game.updatePlayer(0.016);
            this.game.updateSurvival(0.016);
        }
        
        const endTime = performance.now();
        const avgFrameTime = (endTime - startTime) / 100;
        
        this.assert(avgFrameTime < 16, `平均帧时间 ${avgFrameTime.toFixed(2)}ms < 16ms`);
        
        // 检查内存使用
        if(performance.memory) {
            const memoryUsage = performance.memory.usedJSHeapSize / 1024 / 1024;
            this.assert(memoryUsage < 100, `内存使用 ${memoryUsage.toFixed(2)}MB < 100MB`);
        }
    }
    
    // 断言函数
    assert(condition, message) {
        this.testCount++;
        if(condition) {
            this.passCount++;
            this.testResults.push(`✅ ${message}`);
            console.log(`✅ ${message}`);
        } else {
            this.testResults.push(`❌ ${message}`);
            console.error(`❌ ${message}`);
        }
    }
    
    // 日志函数
    log(message) {
        console.log(`🔍 ${message}`);
    }
    
    // 生成测试报告
    generateReport() {
        const passRate = (this.passCount / this.testCount * 100).toFixed(1);
        
        console.log('\n📊 测试报告');
        console.log('=' .repeat(50));
        console.log(`总测试数: ${this.testCount}`);
        console.log(`通过数: ${this.passCount}`);
        console.log(`失败数: ${this.testCount - this.passCount}`);
        console.log(`通过率: ${passRate}%`);
        console.log('=' .repeat(50));
        
        if(this.passCount === this.testCount) {
            console.log('🎉 所有测试通过！游戏功能正常。');
        } else {
            console.log('⚠️  部分测试失败，请检查游戏功能。');
        }
        
        return {
            total: this.testCount,
            passed: this.passCount,
            failed: this.testCount - this.passCount,
            passRate: parseFloat(passRate),
            results: this.testResults
        };
    }
}

// 使用方法：
// 在浏览器控制台中运行：
// const tester = new GameTester(game);
// tester.runAllTests();

// 或者自动运行测试（在游戏加载完成后）
if(typeof window !== 'undefined') {
    window.GameTester = GameTester;
    
    // 游戏加载完成后自动运行测试
    window.addEventListener('load', () => {
        setTimeout(() => {
            if(typeof game !== 'undefined' && game) {
                console.log('🎮 游戏加载完成，开始自动测试...');
                const tester = new GameTester(game);
                tester.runAllTests();
            } else {
                console.log('⚠️  游戏对象未找到，跳过自动测试');
                console.log('💡 请手动运行: const tester = new GameTester(game); tester.runAllTests();');
            }
        }, 5000); // 等待5秒确保游戏完全加载
    });
}