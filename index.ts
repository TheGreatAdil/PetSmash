import { startServer, PlayerEvent } from 'hytopia';
import worldMap from './assets/maps/boilerplate.json';

import GameManager from './classes/GameManager';

startServer(world => {
  // Load the map
  world.loadMap(worldMap);

  world.simulation.enableDebugRendering(true);

  // Setup lighting for a friendly, bright environment
  world.setAmbientLightIntensity(1);
  world.setAmbientLightColor({ r: 255, g: 248, b: 220 }); // Warm ambient light

  world.setDirectionalLightIntensity(2);
  world.setDirectionalLightColor({ r: 255, g: 100, b: 100 });

  // Setup the pet game
  GameManager.instance.setupGame(world);

  // Handle player joining
  world.on(PlayerEvent.JOINED_WORLD, ({ player }) => {
    console.log(`Player ${player.username} joined the pet game`);
    
    // Send welcome message
    world.chatManager.sendPlayerMessage(
      player, 
      'Welcome to Pet Adventure! Click on coin stacks to command your pet to attack them!', 
      '00FF00'
    );

    // Spawn the player with their pet
    GameManager.instance.spawnPlayerEntity(player);
  });

  // Handle player leaving
  world.on(PlayerEvent.LEFT_WORLD, ({ player }) => {
    console.log(`Player ${player.username} left the pet game`);
    
    // Clean up player and pet entities
    GameManager.instance.cleanupPlayer(player);
  });

  console.log('Pet Adventure game server started!');
});

// ================================================================

// gameConfig.ts - Configuration file for game settings
export const GAME_CONFIG = {
  // Pet settings
  PET_FOLLOW_DISTANCE: 3,
  PET_ATTACK_DISTANCE: 1.5,
  PET_SPEED: 4,
  PET_ATTACK_DAMAGE: 10,
  PET_ATTACK_INTERVAL_MS: 1000,
  PET_BASE_HEALTH: 50,

  // Player settings
  PLAYER_BASE_HEALTH: 100,
  PLAYER_INTERACTION_RANGE: 8,
  COIN_COLLECTION_DISTANCE: 2,

  // Coin stack settings
  COIN_STACK_MIN_HEALTH: 50,
  COIN_STACK_MAX_HEALTH: 150,
  COIN_STACK_MIN_VALUE: 1,
  COIN_STACK_MAX_VALUE: 3,
  COIN_STACK_MIN_COUNT: 5,
  COIN_STACK_MAX_COUNT: 15,
  COIN_STACK_SPAWN_INTERVAL_MS: 15000,
  MAX_COIN_STACKS: 8,

  // World settings
  COIN_LIFETIME_MS: 30000,
  SPAWN_RADIUS: 25,

  // Audio settings
  MASTER_VOLUME: 0.5,
  SFX_VOLUME: 0.7,
  MUSIC_VOLUME: 0.3,

  // UI settings
  UI_UPDATE_INTERVAL_MS: 100,
  NOTIFICATION_DURATION_MS: 3000,
};

// Pet types configuration
export const PET_TYPES = {
  DOG: {
    id: 'dog',
    name: 'Dog',
    modelUri: 'models/pets/dog.gltf',
    health: 50,
    attackDamage: 10,
    speed: 4,
    size: 0.3
  },
  CAT: {
    id: 'cat',
    name: 'Cat',
    modelUri: 'models/pets/cat.gltf',
    health: 40,
    attackDamage: 8,
    speed: 5,
    size: 0.25
  },
  DRAGON: {
    id: 'dragon',
    name: 'Dragon',
    modelUri: 'models/pets/dragon.gltf',
    health: 80,
    attackDamage: 15,
    speed: 3,
    size: 0.4
  },
  WOLF: {
    id: 'wolf',
    name: 'Wolf',
    modelUri: 'models/pets/wolf.gltf',
    health: 60,
    attackDamage: 12,
    speed: 4.5,
    size: 0.35
  }
};

// Spawn point configurations
export const SPAWN_POINTS = {
  PLAYER_SPAWN: { x: 0, y: 2, z: 0 },
  COIN_STACK_SPAWN_POINTS: [
    { x: 10, y: 2, z: 10 },
    { x: -10, y: 2, z: 10 },
    { x: 10, y: 2, z: -10 },
    { x: -10, y: 2, z: -10 },
    { x: 0, y: 2, z: 15 },
    { x: 0, y: 2, z: -15 },
    { x: 15, y: 2, z: 0 },
    { x: -15, y: 2, z: 0 },
    { x: 20, y: 2, z: 20 },
    { x: -20, y: 2, z: 20 },
    { x: 20, y: 2, z: -20 },
    { x: -20, y: 2, z: -20 },
  ]
};