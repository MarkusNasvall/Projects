using System.Collections;
using System.Collections.Generic;
using System.Numerics;
using System.Runtime.CompilerServices;
using UnityEngine;
using UnityEngine.Animations;
using UnityEngine.InputSystem;


// Lär mer om inputs från https://www.youtube.com/watch?v=m5WsmlEOFiA&ab_channel=samyam
// Visas i inspector
[RequireComponent(typeof(CharacterController))]
[RequireComponent(typeof(PlayerInput))]
public class TwinStickMovement : MonoBehaviour {
    [SerializeField] private float playerSpeed = 5f;
    [SerializeField] private float gravityValue = -9.81f;

    private CharacterController controller;

    private UnityEngine.Vector2 movement;
    private UnityEngine.Vector2 aim;
    private UnityEngine.Vector3 playerVelocity;

    // Hämtar från Action
    private PlayerControls playerControls;
    private PlayerInput playerInput;
    public bool stunlocked = false;

    private void Awake() {
        controller = GetComponent<CharacterController>();
        playerControls = new PlayerControls();
        playerInput = GetComponent<PlayerInput>();
        stunlocked = false;
    }

    private void OnEnable() {
        playerControls.Enable();    
    }

    private void OnDisable() {
        playerControls.Disable();
    }

    // Update is called once per frame
    void Update() {
        HandleInput();
        if (!stunlocked)
        {
            HandleMovement();
        }
        HandleRotation();
    }

    void HandleInput() {
        movement = playerControls.Controls.Movement.ReadValue<UnityEngine.Vector2>();
        aim = playerControls.Controls.Aim.ReadValue<UnityEngine.Vector2>();

    }
    // Kommer från Unity documentation
    void HandleMovement() {
        UnityEngine.Vector3 move = new UnityEngine.Vector3(movement.x, 0, movement.y);
        controller.Move(move * Time.deltaTime * playerSpeed);

        playerVelocity.y += gravityValue * Time.deltaTime;
        controller.Move(playerVelocity * Time.deltaTime);
    }

    void HandleRotation() {
        Ray ray = Camera.main.ScreenPointToRay(aim);
        UnityEngine.Plane groundPlane = new UnityEngine.Plane(UnityEngine.Vector3.up, UnityEngine.Vector3.zero);
        float rayDistance;

        if (groundPlane.Raycast(ray, out rayDistance)) {
            UnityEngine.Vector3 point = ray.GetPoint(rayDistance);
            LookAt(point);
        }
    }

    // Function for player to no look upwards
    private void LookAt(UnityEngine.Vector3 lookPoint) {
        // Transform?
        UnityEngine.Vector3 heighCorrectedPoint = new UnityEngine.Vector3(lookPoint.x, transform.position.y, lookPoint.z);
        transform.LookAt(heighCorrectedPoint);
    }

    // New Method to Trigger Stun
    public void GetStunned()
    {
        stunlocked = true;
        StartCoroutine(StunDuration(3f)); // Stun duration of 3 seconds
    }

    System.Collections.IEnumerator StunDuration(float duration)
    {
        yield return new WaitForSeconds(duration);
        stunlocked = false;
    }

}
