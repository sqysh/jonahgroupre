type Props = {
  videoRef: any
  src: string
  poster?: string
}

export default function Video({ videoRef, src, poster }: Props) {
  return (
    <video
      ref={videoRef}
      className="absolute inset-0 w-full h-full object-cover z-0"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      poster={poster}
    >
      <source src={src} type="video/mp4" />
    </video>
  )
}
