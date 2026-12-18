import styles from './ProgressBar.module.css';

type Props = {
  /** Files finished so far. */
  done: number;
  /** Files in the folder. */
  total: number;
};

/** A thin bar under the header showing how far the library scan has got. */
const ProgressBar = ({ done, total }: Props): React.JSX.Element => {
  return (
    <div className={styles.bar}>
      <div className={styles.fill} style={{ width: `${(done / total) * 100}%` }} />
      <span className={styles.label}>
        Analyzing {done} / {total}
      </span>
    </div>
  );
};

export default ProgressBar;
