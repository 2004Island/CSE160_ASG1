// ========================================
// CIRCLE CLASS (Step 10 & 11)
// ========================================
// This class stores all the data needed to draw a circle
// and knows how to draw itself using triangle fan

class Circle {
    constructor(centerX, centerY, radius, color, segments) {
        this.centerX = centerX;
        this.centerY = centerY;
        this.radius = radius;
        this.color = color;      // [r, g, b, a]
        this.segments = segments; // Number of segments to approximate the circle
    }
    
    render() {
        // Build the vertices for the circle
        // We use a triangle fan: center point + points around the circumference
        const vertices = [];
        
        // Center point
        vertices.push(this.centerX, this.centerY);
        
        // Calculate points around the circle
        for (let i = 0; i <= this.segments; i++) {
            const angle = (i * 2 * Math.PI) / this.segments;
            const x = this.centerX + this.radius * Math.cos(angle);
            const y = this.centerY + this.radius * Math.sin(angle);
            vertices.push(x, y);
        }
        
        const vertexArray = new Float32Array(vertices);
        
        // Create a buffer object
        const vertexBuffer = gl.createBuffer();
        if (!vertexBuffer) {
            console.error('Failed to create buffer object');
            return;
        }
        
        // Bind the buffer object to target
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
        
        // Write data into the buffer object
        gl.bufferData(gl.ARRAY_BUFFER, vertexArray, gl.STATIC_DRAW);
        
        // Assign the buffer object to a_Position variable
        gl.vertexAttribPointer(a_Position, 2, gl.FLOAT, false, 0, 0);
        
        // Enable the assignment to a_Position variable
        gl.enableVertexAttribArray(a_Position);
        
        // Set the color
        gl.uniform4f(u_FragColor, this.color[0], this.color[1], this.color[2], this.color[3]);
        
        // Draw the circle using triangle fan
        // Triangle fan: first vertex is the center, then each subsequent pair forms a triangle
        gl.drawArrays(gl.TRIANGLE_FAN, 0, vertices.length / 2);
        
        // Disable the vertex attribute array (clean up)
        gl.disableVertexAttribArray(a_Position);
    }
}
