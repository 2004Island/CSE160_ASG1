// ========================================
// TRIANGLE CLASS (Step 9)
// ========================================
// This class stores all the data needed to draw a triangle
// and knows how to draw itself

class Triangle {
    constructor(x1, y1, x2, y2, x3, y3, color, size) {
        this.vertices = [
            x1, y1,
            x2, y2,
            x3, y3
        ];
        this.color = color;  // [r, g, b, a]
        this.size = size;    // Not really used for triangles, but kept for consistency
    }
    
    render() {
        // Create a buffer for the triangle vertices
        const vertices = new Float32Array(this.vertices);
        
        // Create a buffer object
        const vertexBuffer = gl.createBuffer();
        if (!vertexBuffer) {
            console.error('Failed to create buffer object');
            return;
        }
        
        // Bind the buffer object to target
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
        
        // Write data into the buffer object
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
        
        // Assign the buffer object to a_Position variable
        gl.vertexAttribPointer(a_Position, 2, gl.FLOAT, false, 0, 0);
        
        // Enable the assignment to a_Position variable
        gl.enableVertexAttribArray(a_Position);
        
        // Set the color
        gl.uniform4f(u_FragColor, this.color[0], this.color[1], this.color[2], this.color[3]);
        
        // Draw the triangle
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        
        // Disable the vertex attribute array (clean up)
        gl.disableVertexAttribArray(a_Position);
    }
}
