varying vec2 v;
uniform sampler2D t;

void main(){
  gl_FragColor = texture2D(t, v);
}
