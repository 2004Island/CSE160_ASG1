// ========================================
// POINT CLASS (Step 6)
// ========================================
// This class stores all the data needed to draw a point
// and knows how to draw itself

class Point {
    constructor(x, y, color, size) {
        this.position = [x, y];
        this.color = color;       // [r, g, b, a]
        this.size = size;
    }
    
    render() {
        // Set the vertex position
        gl.vertexAttrib3f(a_Position, this.position[0], this.position[1], 0.0);
        
        // Set the point size
        gl.vertexAttrib1f(a_PointSize, this.size);
        
        // Set the color
        gl.uniform4f(u_FragColor, this.color[0], this.color[1], this.color[2], this.color[3]);
        
        // Draw the point
        gl.drawArrays(gl.POINTS, 0, 1);
    }
}
