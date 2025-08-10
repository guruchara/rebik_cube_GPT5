let scene, camera, renderer;
let cubeGroup;
let cubelets = [];
let cubeSize = 3;

let moveQueue = [];
let isAnimating = false;
let scrambleMoves = [];

init();
buildCube(cubeSize);
animate();

document.getElementById('buildBtn').addEventListener('click', () => {
    clearQueue();
    cubeSize = parseInt(document.getElementById('cubeSize').value);
    scene.remove(cubeGroup);
    cubelets = [];
    buildCube(cubeSize);
});

document.getElementById('scrambleBtn').addEventListener('click', () => {
    clearQueue();
    scrambleMoves = [];
    for (let i = 0; i < 20; i++) {
        const axis = ['x', 'y', 'z'][Math.floor(Math.random() * 3)];
        const layer = Math.floor(Math.random() * cubeSize);
        const dir = Math.random() > 0.5 ? 1 : -1;
        scrambleMoves.push({ axis, layer, dir });
        queueMove(axis, layer, dir);
    }
    runQueue();
});

document.getElementById('solveBtn').addEventListener('click', () => {
    clearQueue();
    scrambleMoves.slice().reverse().forEach(m => {
        queueMove(m.axis, m.layer, -m.dir);
    });
    runQueue();
});

function init() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(5, 5, 5);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    const light = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(light);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.5);
    dirLight.position.set(5, 5, 5);
    scene.add(dirLight);
}

function buildCube(size) {
    cubeGroup = new THREE.Group();
    const offset = (size - 1) / 2;
    const geometry = new THREE.BoxGeometry(0.95, 0.95, 0.95);

    // Face colors: White, White, Red, Red, Dark Green, Dark Green
    const colors = [
        0xffffff, // top
        0xffffff, // bottom
        0xff0000, // right
        0xff0000, // left
        0x006400, // front (dark green)
        0x006400  // back (dark green)
    ];

    for (let x = 0; x < size; x++) {
        for (let y = 0; y < size; y++) {
            for (let z = 0; z < size; z++) {
                // Create colored cube faces
                const materials = colors.map(c => new THREE.MeshLambertMaterial({ color: c }));
                const cubelet = new THREE.Mesh(geometry, materials);

                // Black border edges
                const edges = new THREE.EdgesGeometry(geometry);
                const lineMaterial = new THREE.LineBasicMaterial({
                    color: 0x000000 // pure black
                });
                const line = new THREE.LineSegments(edges, lineMaterial);

                // Attach border to cubelet
                cubelet.add(line);

                // Position cubelet
                cubelet.position.set(x - offset, y - offset, z - offset);
                cubelets.push(cubelet);
                cubeGroup.add(cubelet);
            }
        }
    }

    scene.add(cubeGroup);
}



function queueMove(axis, layer, dir) {
    moveQueue.push(() => rotateLayer(axis, layer, dir, runQueue));
}

function runQueue() {
    if (!isAnimating && moveQueue.length > 0) {
        const nextMove = moveQueue.shift();
        nextMove();
    }
}

function clearQueue() {
    moveQueue = [];
    isAnimating = false;
}

function rotateLayer(axis, layer, dir, onComplete) {
    isAnimating = true;
    const layerGroup = new THREE.Group();
    const tolerance = 0.01;
    const layerPos = layer - (cubeSize - 1) / 2;

    cubelets.forEach(c => {
        if (Math.abs(c.position[axis] - layerPos) < tolerance) {
            layerGroup.add(c);
        }
    });
    cubeGroup.add(layerGroup);

    gsap.to(layerGroup.rotation, {
        [axis]: layerGroup.rotation[axis] + dir * Math.PI / 2,
        duration: 0.3,
        ease: "power1.inOut",
        onComplete: () => {
            layerGroup.updateMatrixWorld();
            while (layerGroup.children.length > 0) {
                const obj = layerGroup.children[0];
                obj.applyMatrix4(layerGroup.matrix);
                cubeGroup.add(obj);
            }
            cubeGroup.remove(layerGroup);
            isAnimating = false;
            onComplete();
        }
    });
}

function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}
