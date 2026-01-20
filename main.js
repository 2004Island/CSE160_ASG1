// ========================================
// GLOBAL VARIABLES
// ========================================

// WebGL context and canvas
let canvas;
let gl;

// Shader program
let a_Position;
let a_PointSize;
let u_FragColor;

// Current drawing state
let g_selectedColor = [1.0, 0.0, 0.0, 1.0]; // RGBA
let g_selectedSize = 10;
let g_selectedType = 'point'; // 'point', 'triangle', 'circle'
let g_selectedSegments = 10;

// Grid settings
let g_gridEnabled = false;
let g_gridSize = 20; // Number of grid divisions (creates a 20x20 grid)
let g_snapToGrid = false;

// List of all shapes to draw
let shapesList = [];

// For triangle drawing - we need 3 points
let trianglePoints = [];

// Preview shape - what user will see before finalizing
let previewShape = null;

// ========================================
// VERTEX SHADER
// ========================================
const VSHADER_SOURCE = `
    attribute vec4 a_Position;
    attribute float a_PointSize;
    void main() {
        gl_Position = a_Position;
        gl_PointSize = a_PointSize;
    }
`;

// ========================================
// FRAGMENT SHADER
// ========================================
const FSHADER_SOURCE = `
    precision mediump float;
    uniform vec4 u_FragColor;
    void main() {
        gl_FragColor = u_FragColor;
    }
`;

// ========================================
// MAIN INITIALIZATION
// ========================================
function main() {
    setupWebGL();
    connectVariablesToGLSL();
    setupUIHandlers();
    
    // Set up mouse event handlers
    canvas.onmousedown = handleClick;
    canvas.onmousemove = handleMouseMove;
    
    // Clear color and enable depth testing
    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);
}

// ========================================
// STEP 3: SETUP WEBGL
// ========================================
function setupWebGL() {
    // Get the canvas element
    canvas = document.getElementById('webgl');
    if (!canvas) {
        console.error('Failed to get canvas element');
        return;
    }
    
    // Get WebGL context with preserveDrawingBuffer for better performance
    gl = canvas.getContext("webgl", { preserveDrawingBuffer: true });
    if (!gl) {
        console.error('Failed to get WebGL context');
        return;
    }
    
    // Set viewport to match canvas dimensions
    gl.viewport(0, 0, canvas.width, canvas.height);
}

// ========================================
// STEP 3: CONNECT VARIABLES TO GLSL
// ========================================
function connectVariablesToGLSL() {
    // Compile and set up shaders
    if (!initShaders(gl, VSHADER_SOURCE, FSHADER_SOURCE)) {
        console.error('Failed to initialize shaders');
        return;
    }
    
    // Get the storage location of attribute variables
    a_Position = gl.getAttribLocation(gl.program, 'a_Position');
    if (a_Position < 0) {
        console.error('Failed to get storage location of a_Position');
        return;
    }
    
    a_PointSize = gl.getAttribLocation(gl.program, 'a_PointSize');
    if (a_PointSize < 0) {
        console.error('Failed to get storage location of a_PointSize');
        return;
    }
    
    // Get the storage location of uniform variables
    u_FragColor = gl.getUniformLocation(gl.program, 'u_FragColor');
    if (!u_FragColor) {
        console.error('Failed to get storage location of u_FragColor');
        return;
    }
}

// ========================================
// SHADER INITIALIZATION HELPER
// ========================================
function initShaders(gl, vshader, fshader) {
    const program = createProgram(gl, vshader, fshader);
    if (!program) {
        console.error('Failed to create program');
        return false;
    }
    
    gl.useProgram(program);
    gl.program = program;
    return true;
}

function createProgram(gl, vshader, fshader) {
    // Create shader objects
    const vertexShader = loadShader(gl, gl.VERTEX_SHADER, vshader);
    const fragmentShader = loadShader(gl, gl.FRAGMENT_SHADER, fshader);
    if (!vertexShader || !fragmentShader) {
        return null;
    }
    
    // Create a program object
    const program = gl.createProgram();
    if (!program) {
        return null;
    }
    
    // Attach shaders to program
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    
    // Link program
    gl.linkProgram(program);
    
    // Check if linking succeeded
    const linked = gl.getProgramParameter(program, gl.LINK_STATUS);
    if (!linked) {
        const error = gl.getProgramInfoLog(program);
        console.error('Failed to link program: ' + error);
        gl.deleteProgram(program);
        gl.deleteShader(fragmentShader);
        gl.deleteShader(vertexShader);
        return null;
    }
    
    return program;
}

function loadShader(gl, type, source) {
    // Create shader object
    const shader = gl.createShader(type);
    if (shader == null) {
        console.error('Unable to create shader');
        return null;
    }
    
    // Set shader source code
    gl.shaderSource(shader, source);
    
    // Compile shader
    gl.compileShader(shader);
    
    // Check compilation status
    const compiled = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
    if (!compiled) {
        const error = gl.getShaderInfoLog(shader);
        console.error('Failed to compile shader: ' + error);
        gl.deleteShader(shader);
        return null;
    }
    
    return shader;
}

// ========================================
// STEP 4-5: UI HANDLERS
// ========================================
function setupUIHandlers() {
    // Color sliders
    document.getElementById('redSlider').oninput = function() {
        g_selectedColor[0] = this.value / 100;
        document.getElementById('redValue').textContent = this.value;
        updateColorPreview();
    };
    
    document.getElementById('greenSlider').oninput = function() {
        g_selectedColor[1] = this.value / 100;
        document.getElementById('greenValue').textContent = this.value;
        updateColorPreview();
    };
    
    document.getElementById('blueSlider').oninput = function() {
        g_selectedColor[2] = this.value / 100;
        document.getElementById('blueValue').textContent = this.value;
        updateColorPreview();
    };
    
    // Size slider
    document.getElementById('sizeSlider').oninput = function() {
        g_selectedSize = this.value;
        document.getElementById('sizeValue').textContent = this.value;
    };
    
    // Segments slider
    document.getElementById('segmentsSlider').oninput = function() {
        g_selectedSegments = this.value;
        document.getElementById('segmentsValue').textContent = this.value;
    };
    
    // Grid toggle
    document.getElementById('gridToggle').onchange = function() {
        g_gridEnabled = this.checked;
        renderAllShapes();
    };
    
    // Grid size slider
    document.getElementById('gridSizeSlider').oninput = function() {
        g_gridSize = this.value;
        document.getElementById('gridSizeValue').textContent = this.value;
        renderAllShapes();
    };
    
    // Snap to grid toggle
    document.getElementById('snapToggle').onchange = function() {
        g_snapToGrid = this.checked;
    };
    
    // Shape type buttons
    document.getElementById('pointBtn').onclick = function() {
        g_selectedType = 'point';
        trianglePoints = []; // Clear triangle points
        previewShape = null; // Clear preview
        updateActiveButton('pointBtn');
        document.getElementById('triangleStatus').style.display = 'none';
        renderAllShapes();
    };
    
    document.getElementById('triangleBtn').onclick = function() {
        g_selectedType = 'triangle';
        trianglePoints = []; // Clear triangle points
        previewShape = null; // Clear preview
        updateActiveButton('triangleBtn');
        document.getElementById('triangleStatus').style.display = 'block';
        updateTriangleStatus();
        renderAllShapes();
    };
    
    document.getElementById('circleBtn').onclick = function() {
        g_selectedType = 'circle';
        trianglePoints = []; // Clear triangle points
        previewShape = null; // Clear preview
        updateActiveButton('circleBtn');
        document.getElementById('triangleStatus').style.display = 'none';
        renderAllShapes();
    };
    
    // Clear button
    document.getElementById('clearBtn').onclick = function() {
        shapesList = [];
        trianglePoints = [];
        previewShape = null;
        renderAllShapes();
        updateUndoButton();
    };
    
    // Undo button
    document.getElementById('undoBtn').onclick = function() {
        if (shapesList.length > 0) {
            shapesList.pop(); // Remove last shape
            renderAllShapes();
            updateUndoButton();
        }
    };
    
    // Initialize undo button state
    updateUndoButton();
    
    // Initialize color preview
    updateColorPreview();
}

function updateActiveButton(activeId) {
    document.querySelectorAll('.shape-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(activeId).classList.add('active');
}

function updateColorPreview() {
    const r = Math.floor(g_selectedColor[0] * 255);
    const g = Math.floor(g_selectedColor[1] * 255);
    const b = Math.floor(g_selectedColor[2] * 255);
    document.getElementById('colorPreview').style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
}

function updateTriangleStatus() {
    if (g_selectedType === 'triangle') {
        const pointsNeeded = 3 - trianglePoints.length;
        if (pointsNeeded > 0) {
            document.getElementById('triangleStatus').textContent = 
                `Click ${pointsNeeded} more point${pointsNeeded > 1 ? 's' : ''} (${trianglePoints.length}/3)`;
        } else {
            document.getElementById('triangleStatus').textContent = 'Triangle complete! Click to start another.';
        }
    }
}

function updateUndoButton() {
    const undoBtn = document.getElementById('undoBtn');
    if (shapesList.length === 0) {
        undoBtn.disabled = true;
    } else {
        undoBtn.disabled = false;
    }
}

// ========================================
// STEP 3 & 8: CLICK HANDLER
// ========================================
function handleClick(ev) {
    let [x, y] = convertCoordinates(ev);
    [x, y] = snapToGrid(x, y); // Apply grid snapping
    
    if (g_selectedType === 'point') {
        // Create a new point
        const point = new Point(x, y, g_selectedColor.slice(), g_selectedSize);
        shapesList.push(point);
        renderAllShapes();
        updateUndoButton();
    } 
    else if (g_selectedType === 'triangle') {
        // Add point to triangle points array
        trianglePoints.push({x: x, y: y});
        
        // Update status message
        updateTriangleStatus();
        
        // When we have 3 points, create a triangle
        if (trianglePoints.length === 3) {
            const triangle = new Triangle(
                trianglePoints[0].x, trianglePoints[0].y,
                trianglePoints[1].x, trianglePoints[1].y,
                trianglePoints[2].x, trianglePoints[2].y,
                g_selectedColor.slice(),
                g_selectedSize
            );
            shapesList.push(triangle);
            trianglePoints = []; // Reset for next triangle
            previewShape = null; // Clear preview
            updateTriangleStatus(); // Update status after completion
            updateUndoButton();
        }
        renderAllShapes();
    } 
    else if (g_selectedType === 'circle') {
        // Create a new circle
        const circle = new Circle(x, y, g_selectedSize / 200.0, g_selectedColor.slice(), g_selectedSegments);
        shapesList.push(circle);
        renderAllShapes();
        updateUndoButton();
    }
}

// ========================================
// MOUSE MOVE HANDLER FOR PREVIEW & DRAG DRAWING
// ========================================
function handleMouseMove(ev) {
    let [x, y] = convertCoordinates(ev);
    
    // Handle drag drawing for points
    if (g_selectedType === 'point' && ev.buttons === 1) {
        [x, y] = snapToGrid(x, y); // Apply snapping for drag drawing
        const point = new Point(x, y, g_selectedColor.slice(), g_selectedSize);
        shapesList.push(point);
        renderAllShapes();
        updateUndoButton();
        return;
    }
    
    // Handle drag drawing for circles
    if (g_selectedType === 'circle' && ev.buttons === 1) {
        [x, y] = snapToGrid(x, y); // Apply snapping for drag drawing
        const circle = new Circle(x, y, g_selectedSize / 200.0, g_selectedColor.slice(), g_selectedSegments);
        shapesList.push(circle);
        renderAllShapes();
        updateUndoButton();
        return;
    }
    
    // Update preview for all shapes (preview shows snapped position)
    [x, y] = snapToGrid(x, y);
    updatePreview(x, y);
}

// ========================================
// PREVIEW UPDATE
// ========================================
function updatePreview(x, y) {
    previewShape = null;
    
    if (g_selectedType === 'point') {
        // Show preview point with semi-transparent color
        const previewColor = [...g_selectedColor.slice(0, 3), 0.5]; // 50% opacity
        previewShape = new Point(x, y, previewColor, g_selectedSize);
    }
    else if (g_selectedType === 'triangle') {
        // Show preview based on how many points we have
        if (trianglePoints.length === 1) {
            // Show line from first point to cursor
            const previewColor = [...g_selectedColor.slice(0, 3), 0.5];
            previewShape = new Triangle(
                trianglePoints[0].x, trianglePoints[0].y,
                x, y,
                x, y, // Duplicate last point for now
                previewColor,
                g_selectedSize
            );
        }
        else if (trianglePoints.length === 2) {
            // Show complete triangle preview
            const previewColor = [...g_selectedColor.slice(0, 3), 0.5];
            previewShape = new Triangle(
                trianglePoints[0].x, trianglePoints[0].y,
                trianglePoints[1].x, trianglePoints[1].y,
                x, y,
                previewColor,
                g_selectedSize
            );
        }
        // Also draw the points we've clicked so far
    }
    else if (g_selectedType === 'circle') {
        // Show preview circle with semi-transparent color
        const previewColor = [...g_selectedColor.slice(0, 3), 0.5];
        previewShape = new Circle(x, y, g_selectedSize / 200.0, previewColor, g_selectedSegments);
    }
    
    renderAllShapes();
}

// Convert canvas coordinates to WebGL coordinates
function convertCoordinates(ev) {
    const rect = ev.target.getBoundingClientRect();
    
    // Get exact mouse position relative to canvas
    const x_pixel = ev.clientX - rect.left;
    const y_pixel = ev.clientY - rect.top;
    
    // Use rect dimensions (displayed size) for accurate conversion
    // This accounts for any CSS scaling
    const x = (x_pixel / rect.width) * 2 - 1;
    const y = -((y_pixel / rect.height) * 2 - 1); // Flip Y axis
    
    return [x, y];
}

// Snap coordinates to grid if snap is enabled
function snapToGrid(x, y) {
    if (!g_snapToGrid || !g_gridEnabled) {
        return [x, y];
    }
    
    // Calculate grid cell size in WebGL coordinates
    const gridCellSize = 2.0 / g_gridSize; // 2.0 because range is -1 to 1
    
    // Snap to nearest grid intersection
    const snappedX = Math.round(x / gridCellSize) * gridCellSize;
    const snappedY = Math.round(y / gridCellSize) * gridCellSize;
    
    return [snappedX, snappedY];
}

// ========================================
// STEP 3: RENDER ALL SHAPES
// ========================================
function renderAllShapes() {
    // Clear the canvas
    gl.clear(gl.COLOR_BUFFER_BIT);
    
    // Draw grid if enabled
    if (g_gridEnabled) {
        drawGrid();
    }
    
    // Draw all shapes in the list
    for (let i = 0; i < shapesList.length; i++) {
        shapesList[i].render();
    }
    
    // Draw triangle points that have been clicked so far
    if (g_selectedType === 'triangle' && trianglePoints.length > 0) {
        const pointColor = [1.0, 1.0, 0.0, 1.0]; // Yellow for clicked points
        for (let i = 0; i < trianglePoints.length; i++) {
            const point = new Point(trianglePoints[i].x, trianglePoints[i].y, pointColor, 8);
            point.render();
        }
    }
    
    // Draw the preview shape on top
    if (previewShape) {
        previewShape.render();
    }
}

// ========================================
// DRAW GRID
// ========================================
function drawGrid() {
    const gridColor = [0.3, 0.3, 0.3, 1.0]; // Dark gray
    const gridCellSize = 2.0 / g_gridSize;
    
    // Create array to hold all grid line vertices
    const vertices = [];
    
    // Vertical lines
    for (let i = 0; i <= g_gridSize; i++) {
        const x = -1.0 + i * gridCellSize;
        vertices.push(x, -1.0);  // Bottom point
        vertices.push(x, 1.0);   // Top point
    }
    
    // Horizontal lines
    for (let i = 0; i <= g_gridSize; i++) {
        const y = -1.0 + i * gridCellSize;
        vertices.push(-1.0, y);  // Left point
        vertices.push(1.0, y);   // Right point
    }
    
    const vertexArray = new Float32Array(vertices);
    
    // Create buffer
    const vertexBuffer = gl.createBuffer();
    if (!vertexBuffer) {
        console.error('Failed to create grid buffer');
        return;
    }
    
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertexArray, gl.STATIC_DRAW);
    gl.vertexAttribPointer(a_Position, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(a_Position);
    
    // Set grid color
    gl.uniform4f(u_FragColor, gridColor[0], gridColor[1], gridColor[2], gridColor[3]);
    
    // Draw all lines
    gl.drawArrays(gl.LINES, 0, vertices.length / 2);
    
    // Clean up
    gl.disableVertexAttribArray(a_Position);
}

// ========================================
// START THE APPLICATION
// ========================================
main();
