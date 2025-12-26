using UnityEngine;

public class EnemyControlAI: MonoBehaviour
{
    public GameObject player;
    private Transform target;
    public float speed;
    private bool shouldMove = true;

    [SerializeField] private EnemyLaser spellToCast;
    [SerializeField] private bool canStun;
    public float shootingInterval = 2.0f; // Time between shots
    private float shootingTimer;
    [SerializeField] private Transform castPoint;
    private Rigidbody enemyRigidbody;
    private bool shouldShoot;


    void Start()
    {
        target = GameObject.FindGameObjectWithTag("Player").GetComponent<Transform>();
        shootingTimer = shootingInterval; // Initialize timer
    }

    void Update()
    {
        float distanceToPlayer = Vector3.Distance(transform.position, target.position);

        // Keep rotating to face the player
        Vector3 directionToPlayer = (target.position - transform.position).normalized;
        Quaternion lookRotation = Quaternion.LookRotation(new Vector3(directionToPlayer.x, 0, directionToPlayer.z));
        transform.rotation = Quaternion.Slerp(transform.rotation, lookRotation, speed * Time.deltaTime);
        // Adjust movement based on distance
        if (distanceToPlayer > 25)
        {
            shouldMove = true;
            shouldShoot = false;
        }
        else if (distanceToPlayer <= 25 && distanceToPlayer > 15 && shouldShoot)
        {
            // Stop moving when within 25 to 15 units
            ShootLaserAtPlayer(); // Enemy shoots at the player

        }
        else if (distanceToPlayer <= 15)
        {
            shouldMove = false;
            shouldShoot = true;
            ShootLaserAtPlayer(); // Enemy shoots at the player
        }

        if (shouldMove)
        {
            transform.position = Vector3.MoveTowards(transform.position, target.position, speed * Time.deltaTime);
        }
    }

    void ShootLaserAtPlayer()
    {
        shootingTimer -= Time.deltaTime;
        if (shootingTimer <= 0)
        {
            EnemyLaser laserInstance = Instantiate(spellToCast, castPoint.position, Quaternion.LookRotation(target.position - castPoint.position)).GetComponent<EnemyLaser>();
            if (laserInstance != null)
            {
                laserInstance.SetCanStun(canStun);
            }
            shootingTimer = shootingInterval; // Reset timer after shooting
        }
    }
}
