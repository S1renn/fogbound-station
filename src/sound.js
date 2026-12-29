// Synthesized location sounds. Start only in response to user input.
class RailwaySound {
  start(){
    if (this.ctx) {
      if (this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
      return;
    }
    if (!window.AudioContext) return;
    const c=this.ctx=new AudioContext();
    this.master=c.createGain();this.master.gain.value=0;this.master.connect(c.destination);
    this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate);
    const samples=this.noise.getChannelData(0);
    for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    this.wind=this.source('noise',410,.4);
    this.motor=this.source('sawtooth',39,1,115);
    this.static=this.source('noise',3700,.6);
    this.rolling=this.source('noise',130,.9);
    this.elapsed=0;
  }
  source(type,hz,q=1,cutoff=0) {
    const c=this.ctx, noise=type==='noise';
    const sound=noise?c.createBufferSource():c.createOscillator();
    if(noise){sound.buffer=this.noise;sound.loop=true;}
    else{sound.type=type;sound.frequency.value=hz;}
    const filter=c.createBiquadFilter(),gain=c.createGain();
    filter.type=noise?'bandpass':'lowpass';filter.frequency.value=cutoff||hz;filter.Q.value=q;
    gain.gain.value=0;sound.connect(filter);filter.connect(gain);gain.connect(this.master);
    sound.start();
    return {sound,filter,level:gain.gain};
  }
  pulse(hz,volume,seconds,type='noise',end=hz) {
    if(!this.ctx)return;
    const {sound,level,filter}=this.source(type,hz,2,hz*3);
    const freq=type==='noise'?filter.frequency:sound.frequency;
    const t=this.ctx.currentTime;
    freq.setValueAtTime(hz,t);freq.exponentialRampToValueAtTime(end,t+seconds);
    level.setValueAtTime(.00001,t);level.linearRampToValueAtTime(volume,t+.008);
    level.exponentialRampToValueAtTime(.00001,t+seconds);sound.stop(t+seconds+.05);
  }
  click() {this.pulse(1700,.4,.11);this.pulse(135,.12,.07,'triangle',61);}
  brake() {this.pulse(2900,.42,1.7,'noise',800);}
  horn() {this.pulse(248,.16,1.35,'sawtooth',230);this.pulse(190,.15,1.65,'sawtooth',178);}
  error() {this.pulse(103,.13,.5,'sawtooth',48);}
  volume(amount) {
    if(this.ctx)this.master.gain.setTargetAtTime(amount*.68,this.ctx.currentTime,.04);
  }
  step(dt,speed,staticNoise,night) {
    if(!this.ctx||this.ctx.state!=='running')return;
    const t=this.ctx.currentTime;
    this.wind.filter.frequency.setTargetAtTime(310+110*Math.sin(t*.43),t,.3);
    this.wind.level.setTargetAtTime(night?.086:.053,t,.3);
    this.motor.sound.frequency.setTargetAtTime(31+speed*1.6,t,.17);
    this.motor.level.setTargetAtTime(speed?.099:.022,t,.23);
    this.static.level.setTargetAtTime(staticNoise*.086,t,.04);
    this.rolling.level.setTargetAtTime(speed*.017,t,.23);
    if(speed && (this.elapsed+=dt*speed)>6.5) {
      this.elapsed%=6.5;this.pulse(373,.44,.19);this.pulse(86,.11,.14,'triangle',53);
    }
  }
}
