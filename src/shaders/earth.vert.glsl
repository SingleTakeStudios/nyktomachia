varying vec2 v;
varying vec3 n, p;

void main(){
  v = uv;
  n = mat3(modelMatrix) * normal;
  vec4 w = modelMatrix * vec4(position,1.);
  p = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
